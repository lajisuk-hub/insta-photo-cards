import './globals.css';
import InAppGuard from './InAppGuard';
export const metadata = {
  title: '내 사진으로 인스타 카드 만들기',
  description: '만들어 둔 카드에 내 사진만 넣으면 바로 완성',
};
export const viewport = { width: 'device-width', initialScale: 1 };
export default function RootLayout({ children }) {
  return (
    <html lang="ko">
      <body><InAppGuard />{children}</body>
    </html>
  );
}
