import {env} from 'cloudflare:workers';
import {getChatGPTUser} from '../../chatgpt-auth';
import {serve} from '../../../lib/event';
export const dynamic='force-dynamic';
export async function POST(request:Request) {
  const user=await getChatGPTUser();
  return serve(request,env,user,env.GENESIS_OWNER || process.env.GENESIS_OWNER);
}
