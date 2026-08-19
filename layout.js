import "./globals.css";

export const metadata = {
  title: "SkillMirror — See the skill gap. Build the future.",
  description: "AI-powered career readiness and skill-gap platform."
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
