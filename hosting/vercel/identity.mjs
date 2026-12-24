import {AsyncLocalStorage} from 'node:async_hooks';
import {Auth} from '@auth/core';
import Google from '@auth/core/providers/google';

const requests = new AsyncLocalStorage();
export const withRequest = (request, action) => requests.run(request, action);
export const chatGPTSignInPath = path => '/auth/signin?callbackUrl=' + encodeURIComponent(path);
export function authenticate(request) {
  return Auth(request, {
    basePath:'/auth', trustHost:true, secret:process.env.AUTH_SECRET,
    providers:[Google({clientId:process.env.AUTH_GOOGLE_ID, clientSecret:process.env.AUTH_GOOGLE_SECRET})],
    callbacks:{
      signIn: ({profile}) => profile?.email_verified === true,
      jwt({token, account}) { if (account) token.sub = account.providerAccountId; return token; },
      session({session, token}) { session.user.id = token.sub; return session; },
    },
  });
}
export async function getChatGPTUser() {
  const current = requests.getStore();
  if (!current?.headers.get('cookie')) return null;
  const response = await authenticate(new Request(new URL('/auth/session', current.url), {headers:{cookie:current.headers.get('cookie')}}));
  if (!response.ok) throw Error('Session service unavailable');
  const session = await response.json();
  const user = session?.user;
  return user?.id && user.email ? {userId:'google:'+user.id, email:user.email, displayName:user.name} : null;
}
