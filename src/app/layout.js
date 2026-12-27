
import "./globals.css";

export const metadata = {
  title: "Decentralized Certificate Network",
  description:
    "A decentralized digital certificate issuance and verification network for participating organizations.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
