// All TL;DW! summaries and Coming up previews. See src/lib/tldw-feed.ts.
import { feedXml, feedResponse } from '../../lib/tldw-feed';

export function GET() {
  return feedResponse(feedXml());
}
