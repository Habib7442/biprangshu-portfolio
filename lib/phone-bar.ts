export function showsPhoneBar(pathname: string): boolean {
  return !/^\/(book|admin)(\/|$)/.test(pathname);
}
