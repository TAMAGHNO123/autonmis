export const metadata = {
  title: 'Autonmis — Operations Dashboard',
  description: 'Live operational intelligence across your integrations',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, padding: 0 }}>{children}</body>
    </html>
  );
}
