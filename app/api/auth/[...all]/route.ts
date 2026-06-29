import { handler } from '@/lib/convex/server';

type AuthHandler = (request: Request) => Response | Promise<Response>;

function stripExpectHeader(handlerFn: AuthHandler): AuthHandler {
  return async (request) => {
    const headers = new Headers(request.headers);
    headers.delete('expect');
    headers.delete('Expect');

    const sanitized = new Request(request.url, {
      method: request.method,
      headers,
      body: request.body,
      duplex: 'half',
    } as RequestInit);

    return handlerFn(sanitized);
  };
}

export const GET = stripExpectHeader(handler.GET);
export const POST = stripExpectHeader(handler.POST);
export const OPTIONS = stripExpectHeader(handler.OPTIONS);
