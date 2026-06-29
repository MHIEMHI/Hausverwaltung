import { type NextRequest, NextResponse } from 'next/server';

const LOGIN_PATH = '/';

function hasAuthCookie(request: NextRequest): boolean {
  return request.cookies
    .getAll()
    .some(
      (cookie) =>
        cookie.name.includes('better-auth') && cookie.value.length > 0
    );
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isAuthed = hasAuthCookie(request);
  const isLoginPage = pathname === LOGIN_PATH;

  if (!isAuthed && !isLoginPage) {
    const url = request.nextUrl.clone();
    url.pathname = LOGIN_PATH;
    return NextResponse.redirect(url);
  }

  if (isAuthed && isLoginPage) {
    const url = request.nextUrl.clone();
    url.pathname = '/orgs';
    url.search = '';
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)'],
};
