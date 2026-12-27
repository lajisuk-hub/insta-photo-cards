import Editor from './Editor';
export const metadata = {
  title: '어린이집 식단표 카드 만들기',
  description: '두 가지 디자인 중에 골라 사진과 글씨를 바꾸고 바로 저장하세요',
  openGraph: { title: '어린이집 식단표 카드 만들기', description: '두 가지 디자인 중에 골라 사진과 글씨를 바꾸고 바로 저장하세요', images: ['https://insta-photo-cards.vercel.app/meal/cute-cover.jpg'] },
};
export default function Page() { return <Editor />; }
