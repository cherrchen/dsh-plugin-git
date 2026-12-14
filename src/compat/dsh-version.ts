/** Exact DSH releases verified for this plugin. */
export const SUPPORTED_DSH_RELEASES = ['0.2.2-rc.5', '0.3.0-rc.1'] as const

export type SupportedDshRelease = typeof SUPPORTED_DSH_RELEASES[number]

/** Verified full remote-seam lanes. Earlier development lanes intentionally omit the optional credentials package. */
export const CREDENTIALS_SEAM_DSH_RELEASES = ['0.2.2-rc.5', '0.3.0-rc.1'] as const
