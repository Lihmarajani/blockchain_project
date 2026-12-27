
const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");

const prisma = new PrismaClient();

async function main() {
  const adminEmail = process.env.PLATFORM_ADMIN_EMAIL;
  const adminPassword = process.env.PLATFORM_ADMIN_PASSWORD;

  if (!adminEmail || !adminPassword) {
    throw new Error(
      "PLATFORM_ADMIN_EMAIL and PLATFORM_ADMIN_PASSWORD must be configured in .env"
    );
  }

  if (adminPassword.length < 12) {
    throw new Error(
      "Platform Administrator password must be at least 12 characters."
    );
  }

  // Hash the Platform Administrator password.
  const adminPasswordHash = await bcrypt.hash(adminPassword, 12);

  // Create or update the Platform Administrator.
  const admin = await prisma.user.upsert({
    where: {
      email: adminEmail,
    },
    update: {
      fullName: "Platform Administrator",
      passwordHash: adminPasswordHash,
      role: "PLATFORM_ADMIN",
      status: "ACTIVE",
      organizationId: null,
    },
    create: {
      fullName: "Platform Administrator",
      email: adminEmail,
      passwordHash: adminPasswordHash,
      role: "PLATFORM_ADMIN",
      status: "ACTIVE",
    },
  });

  // Create or update the approved organization.
  const approvedOrganization = await prisma.organization.upsert({
    where: {
      email: "admin@stjude.edu",
    },
    update: {
      name: "St. Jude Educational Institution",
      status: "APPROVED",
    },
    create: {
      name: "St. Jude Educational Institution",
      email: "admin@stjude.edu",
      status: "APPROVED",
    },
  });

  // Create or update the pending organization.
  const pendingOrganization = await prisma.organization.upsert({
    where: {
      email: "admin@metrotech.org",
    },
    update: {
      name: "MetroTech Organization",
      status: "PENDING",
    },
    create: {
      name: "MetroTech Organization",
      email: "admin@metrotech.org",
      status: "PENDING",
    },
  });

  // Hash the St. Jude Organization Administrator password.
  const stJudePasswordHash = await bcrypt.hash(
    "StJudeDemo2026!",
    12
  );

  // Create or update the St. Jude Organization Administrator.
  const stJudeAdmin = await prisma.user.upsert({
    where: {
      email: "orgadmin@stjude.edu",
    },
    update: {
      fullName: "St. Jude Organization Administrator",
      passwordHash: stJudePasswordHash,
      role: "ORGANIZATION_ADMIN",
      status: "ACTIVE",
      organizationId: approvedOrganization.id,
    },
    create: {
      fullName: "St. Jude Organization Administrator",
      email: "orgadmin@stjude.edu",
      passwordHash: stJudePasswordHash,
      role: "ORGANIZATION_ADMIN",
      status: "ACTIVE",
      organizationId: approvedOrganization.id,
    },
  });

  // Hash the MetroTech Organization Administrator password.
  const metroTechPasswordHash = await bcrypt.hash(
    "MetroTechDemo2026!",
    12
  );

  // Create or update the MetroTech Organization Administrator.
  const metroTechAdmin = await prisma.user.upsert({
    where: {
      email: "carlos@metrotech.org",
    },
    update: {
      fullName: "MetroTech Organization Administrator",
      passwordHash: metroTechPasswordHash,
      role: "ORGANIZATION_ADMIN",
      status: "ACTIVE",
      organizationId: pendingOrganization.id,
    },
    create: {
      fullName: "MetroTech Organization Administrator",
      email: "carlos@metrotech.org",
      passwordHash: metroTechPasswordHash,
      role: "ORGANIZATION_ADMIN",
      status: "ACTIVE",
      organizationId: pendingOrganization.id,
    },
  });

  // Hash the Certificate Holder demo password.
  const holderPasswordHash = await bcrypt.hash(
    "HolderDemo2026!",
    12
  );

  // Create or update the Certificate Holder.
  const certificateHolder = await prisma.user.upsert({
    where: {
      email: "holder@certchain.local",
    },
    update: {
      fullName: "Juan Dela Cruz",
      passwordHash: holderPasswordHash,
      role: "CERTIFICATE_HOLDER",
      status: "ACTIVE",
      organizationId: null,
    },
    create: {
      fullName: "Juan Dela Cruz",
      email: "holder@certchain.local",
      passwordHash: holderPasswordHash,
      role: "CERTIFICATE_HOLDER",
      status: "ACTIVE",
      organizationId: null,
    },
  });

  console.log("\nDatabase seeding completed successfully.\n");

  console.log("PLATFORM ADMINISTRATOR");
  console.log(`Email: ${admin.email}`);

  console.log("\nAPPROVED ORGANIZATION");
  console.log(`Name: ${approvedOrganization.name}`);
  console.log(`Email: ${approvedOrganization.email}`);
  console.log(`Organization Admin: ${stJudeAdmin.email}`);

  console.log("\nPENDING ORGANIZATION");
  console.log(`Name: ${pendingOrganization.name}`);
  console.log(`Email: ${pendingOrganization.email}`);
  console.log(`Organization Admin: ${metroTechAdmin.email}`);

  console.log("\nCERTIFICATE HOLDER");
  console.log(`Name: ${certificateHolder.fullName}`);
  console.log(`Email: ${certificateHolder.email}`);
  console.log("Password: HolderDemo2026!");
  console.log("\n");
}

main()
  .catch((error) => {
    console.error("Database seeding failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
