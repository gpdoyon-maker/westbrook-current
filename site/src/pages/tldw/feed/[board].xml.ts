// One feed per board, e.g. /tldw/feed/city-council.xml. See src/lib/tldw-feed.ts.
import { BOARDS, feedXml, feedResponse } from '../../../lib/tldw-feed';

export function getStaticPaths() {
  return Object.keys(BOARDS).map((board) => ({ params: { board } }));
}

export function GET({ params }: { params: { board: string } }) {
  return feedResponse(feedXml(params.board));
}
