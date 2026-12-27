
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import PDFDocument from "pdfkit";
import QRCode from "qrcode";

import prisma from "@/lib/prisma";
import {
  requireRole,
  requireOrganizationAccess,
  USER_ROLES,
} from "@/lib/auth/authorization";

function formatDate(date) {
  if (!date) return "Not specified";

  return new Date(date).toLocaleDateString("en-PH", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export async function GET(request, { params }) {
  const cookieStore = await cookies();
  const token = cookieStore.get("cert_session")?.value;

  const authentication = await requireRole(token, [
    USER_ROLES.PLATFORM_ADMIN,
    USER_ROLES.ORGANIZATION_ADMIN,
    USER_ROLES.ISSUING_OFFICER,
    USER_ROLES.CERTIFICATE_HOLDER,
  ]);

  if (!authentication.authorized) {
    return NextResponse.json(
      {
        success: false,
        message: authentication.message,
      },
      { status: authentication.status }
    );
  }

  try {
    const { id } = await params;

    if (!id) {
      return NextResponse.json(
        {
          success: false,
          message: "Certificate ID is required.",
        },
        { status: 400 }
      );
    }

    const certificate = await prisma.certificate.findUnique({
      where: { id },
      include: {
        holder: {
          select: {
            id: true,
            fullName: true,
          },
        },
        issuer: {
          select: {
            fullName: true,
          },
        },
        organization: {
          select: {
            id: true,
            name: true,
            address: true,
          },
        },
        goodMoralRequest: {
          select: {
            purpose: true,
          },
        },
        attendance: {
          include: {
            event: {
              select: {
                title: true,
                venue: true,
                startsAt: true,
                endsAt: true,
              },
            },
          },
        },
      },
    });

    if (!certificate) {
      return NextResponse.json(
        {
          success: false,
          message: "Certificate not found.",
        },
        { status: 404 }
      );
    }

    const user = authentication.user;

    const isHolder =
      user.role === USER_ROLES.CERTIFICATE_HOLDER &&
      user.id === certificate.holderId;

    const hasOrganizationAccess = requireOrganizationAccess(
      user,
      certificate.organizationId
    );

    if (!isHolder && !hasOrganizationAccess) {
      return NextResponse.json(
        {
          success: false,
          message: "You do not have permission to download this certificate.",
        },
        { status: 403 }
      );
    }

    if (!certificate.qrCodeData) {
      return NextResponse.json(
        {
          success: false,
          message: "Certificate verification data is unavailable.",
        },
        { status: 500 }
      );
    }

    const isEventCertificate =
      certificate.type === "EVENT_PARTICIPATION";

    if (isEventCertificate && !certificate.attendance?.event) {
      return NextResponse.json(
        {
          success: false,
          message: "Event information for this certificate is unavailable.",
        },
        { status: 500 }
      );
    }

    if (
      certificate.type !== "GOOD_MORAL" &&
      certificate.type !== "EVENT_PARTICIPATION"
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Unsupported certificate type.",
        },
        { status: 400 }
      );
    }

    // Generate the QR code image.
    const qrCodeBuffer = await QRCode.toBuffer(
      certificate.qrCodeData,
      {
        type: "png",
        width: 220,
        margin: 2,
        errorCorrectionLevel: "H",
      }
    );

    const certificateTitle = isEventCertificate
      ? "Certificate of Event Participation"
      : "Good Moral Certificate";

    // Generate the PDF in memory.
    const document = new PDFDocument({
      size: "A4",
      layout: "landscape",
      margins: {
        top: 45,
        bottom: 45,
        left: 55,
        right: 55,
      },
      info: {
        Title: certificateTitle,
        Author: certificate.organization.name,
        Subject: "Digital Certificate",
      },
    });

    const pdfChunks = [];

    const pdfBufferPromise = new Promise((resolve, reject) => {
      document.on("data", (chunk) => pdfChunks.push(chunk));
      document.on("end", () => resolve(Buffer.concat(pdfChunks)));
      document.on("error", reject);
    });

    const pageWidth = document.page.width;
    const pageHeight = document.page.height;

    // Outer certificate border.
    document
      .lineWidth(3)
      .strokeColor("#142d4e")
      .rect(25, 25, pageWidth - 50, pageHeight - 50)
      .stroke();

    // Inner certificate border.
    document
      .lineWidth(1)
      .strokeColor("#0d9488")
      .rect(34, 34, pageWidth - 68, pageHeight - 68)
      .stroke();

    // Organization heading.
    document
      .font("Helvetica-Bold")
      .fontSize(22)
      .fillColor("#142d4e")
      .text(certificate.organization.name.toUpperCase(), 65, 65, {
        align: "center",
        width: pageWidth - 130,
      });

    document
      .font("Helvetica")
      .fontSize(10)
      .fillColor("#64748b")
      .text(certificate.organization.address || "", 65, 95, {
        align: "center",
        width: pageWidth - 130,
      });

    if (isEventCertificate) {
      const event = certificate.attendance.event;

      // Event Participation Certificate title.
      document
        .font("Helvetica-Bold")
        .fontSize(30)
        .fillColor("#142d4e")
        .text("CERTIFICATE OF PARTICIPATION", 65, 145, {
          align: "center",
          width: pageWidth - 130,
          characterSpacing: 1,
        });

      document
        .font("Helvetica")
        .fontSize(14)
        .fillColor("#475569")
        .text("THIS CERTIFICATE IS PROUDLY PRESENTED TO", 65, 205, {
          align: "center",
          width: pageWidth - 130,
        });

      // Certificate holder name.
      document
        .font("Helvetica-Bold")
        .fontSize(27)
        .fillColor("#0f766e")
        .text(certificate.holder.fullName.toUpperCase(), 65, 245, {
          align: "center",
          width: pageWidth - 130,
        });

      document
        .font("Helvetica")
        .fontSize(13)
        .fillColor("#334155")
        .text(
          "In recognition of their participation in the following event:",
          65,
          300,
          {
            align: "center",
            width: pageWidth - 130,
          }
        );

      // Event information.
      document
        .font("Helvetica-Bold")
        .fontSize(20)
        .fillColor("#142d4e")
        .text(event.title, 90, 335, {
          align: "center",
          width: pageWidth - 180,
        });

      document
        .font("Helvetica")
        .fontSize(12)
        .fillColor("#475569")
        .text(`Venue: ${event.venue}`, 100, 380, {
          align: "center",
          width: pageWidth - 200,
        });

      const eventDate =
        event.endsAt &&
        new Date(event.endsAt).toDateString() !==
          new Date(event.startsAt).toDateString()
          ? `${formatDate(event.startsAt)} - ${formatDate(event.endsAt)}`
          : formatDate(event.startsAt);

      document.text(`Event Date: ${eventDate}`, 100, 400, {
        align: "center",
        width: pageWidth - 200,
      });

    } else {
      // Existing Good Moral Certificate layout.
      document
        .font("Helvetica-Bold")
        .fontSize(30)
        .fillColor("#142d4e")
        .text("CERTIFICATE OF GOOD MORAL CHARACTER", 65, 145, {
          align: "center",
          width: pageWidth - 130,
          characterSpacing: 1,
        });

      document
        .font("Helvetica")
        .fontSize(14)
        .fillColor("#475569")
        .text("THIS IS TO CERTIFY THAT", 65, 210, {
          align: "center",
          width: pageWidth - 130,
        });

      // Certificate holder name.
      document
        .font("Helvetica-Bold")
        .fontSize(27)
        .fillColor("#0f766e")
        .text(certificate.holder.fullName.toUpperCase(), 65, 250, {
          align: "center",
          width: pageWidth - 130,
        });

      // Certification statement.
      document
        .font("Helvetica")
        .fontSize(13)
        .fillColor("#334155")
        .text(
          "has been issued this Good Moral Certificate by the undersigned organization.",
          75,
          310,
          {
            align: "center",
            width: pageWidth - 150,
          }
        );

      const purpose =
        certificate.goodMoralRequest?.purpose ||
        "Official documentation.";

      document
        .fontSize(12)
        .text(`Purpose: ${purpose}`, 75, 350, {
          align: "center",
          width: pageWidth - 150,
        });
    }

    // Issuance information.
    document
      .font("Helvetica")
      .fontSize(10)
      .fillColor("#475569")
      .text(
        `Certificate Number: ${certificate.certificateNumber}`,
        65,
        435,
        {
          align: "center",
          width: pageWidth - 130,
        }
      );

    document.text(
      `Date Issued: ${formatDate(certificate.issuedAt)}`,
      65,
      452,
      {
        align: "center",
        width: pageWidth - 130,
      }
    );

    // Issuer information.
    document
      .font("Helvetica-Bold")
      .fontSize(12)
      .fillColor("#142d4e")
      .text(certificate.issuer.fullName, 75, pageHeight - 105, {
        width: 230,
        align: "center",
      });

    document
      .moveTo(95, pageHeight - 108)
      .lineTo(285, pageHeight - 108)
      .strokeColor("#64748b")
      .lineWidth(1)
      .stroke();

    document
      .font("Helvetica")
      .fontSize(9)
      .fillColor("#64748b")
      .text("Authorized Issuer", 75, pageHeight - 92, {
        width: 230,
        align: "center",
      });

    // QR code.
    document.image(
      qrCodeBuffer,
      pageWidth - 155,
      pageHeight - 145,
      {
        width: 90,
        height: 90,
      }
    );

    document
      .font("Helvetica")
      .fontSize(8)
      .fillColor("#475569")
      .text(
        "Scan to verify certificate",
        pageWidth - 175,
        pageHeight - 48,
        {
          width: 130,
          align: "center",
        }
      );

    // Revocation notice, if applicable.
    if (certificate.status === "REVOKED") {
      document
        .save()
        .rotate(-25, {
          origin: [pageWidth / 2, pageHeight / 2],
        })
        .font("Helvetica-Bold")
        .fontSize(65)
        .fillColor("#dc2626")
        .fillOpacity(0.25)
        .text("REVOKED", 130, pageHeight / 2 - 30, {
          width: pageWidth - 260,
          align: "center",
        })
        .restore()
        .fillOpacity(1);
    }

    document.end();

    const pdfBuffer = await pdfBufferPromise;

    return new Response(pdfBuffer, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${certificate.certificateNumber}.pdf"`,
        "Content-Length": String(pdfBuffer.length),
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    console.error("Certificate PDF generation error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to generate the certificate PDF.",
      },
      { status: 500 }
    );
  }
}
