export function shouldRenderApiNotFound(pathname: string): boolean {
  return pathname === '/api'
    || pathname.startsWith('/api/')
    || pathname === '/graphql'
    || pathname.startsWith('/graphql/')
    || pathname === '/server-status'
    || pathname.startsWith('/server-status/');
}
