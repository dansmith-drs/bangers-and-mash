import { TouringAtlas } from '@/components/atlas/TouringAtlas';
import { getVenues } from '@/data/sheets-gateway';

export const revalidate = 300;

export default async function HomePage() {
  const { venues, source } = await getVenues();

  return <TouringAtlas venues={venues} source={source} />;
}
