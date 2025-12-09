import "./globals.css";

export const metadata = {
  title: "CRM Tracker",
  description: "Collaborative CRM contact tracker",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
