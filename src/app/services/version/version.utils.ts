export interface VersionInfo {
  version: string;
  commit: string;
  buildDate: string;
}

export const UNKNOWN = '-';

/** true si la versión o el commit de la WebUI servida difieren de la compilada. Si no llega, false. */
export function isStaleBundle(compiled: VersionInfo, served: VersionInfo | null | undefined): boolean {
  if (!compiled || !served) {
    return false;
  }
  return compiled.version !== served.version || compiled.commit !== served.commit;
}

/** true si WebUI y API tienen versiones distintas. False si alguna es desconocida o si ambas son develop. */
export function versionsDiffer(webui: VersionInfo | null | undefined, api: VersionInfo | null | undefined): boolean {
  if (!webui || !api || !webui.version || !api.version) {
    return false;
  }
  if (webui.version === UNKNOWN || api.version === UNKNOWN) {
    return false;
  }
  if (webui.version === 'develop' && api.version === 'develop') {
    return false;
  }
  return webui.version !== api.version;
}

/** Los 7 primeros caracteres del commit, o '-'. */
export function shortCommit(commit: string | null | undefined): string {
  if (!commit || commit === UNKNOWN) {
    return UNKNOWN;
  }
  return commit.substring(0, 7);
}
