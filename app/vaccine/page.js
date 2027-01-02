import Maker from './Maker';
const title = '찰칵백신 카드뉴스 받기', description = '우리 원이 아이를 지키는 방법! 어린이집 이름만 넣으면 카드 7장이 완성돼요';
export const metadata = { title, description, openGraph: { title, description, images: ['https://insta-photo-cards.vercel.app/vaccine/photo-cover.jpg'] } };
export default function Page() { return <Maker />; }
