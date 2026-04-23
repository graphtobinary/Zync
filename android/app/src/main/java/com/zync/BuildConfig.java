package com.zync;

/**
 * Compatibility shim for generated React Native entrypoint.
 *
 * Some RN/Gradle autolinking generators may reference the historical app package
 * (com.zync) when checking feature flags. The real BuildConfig lives under the
 * current applicationId/namespace (com.bq011.zync).
 */
public final class BuildConfig {
  private BuildConfig() {}

  public static final boolean IS_NEW_ARCHITECTURE_ENABLED =
      com.bq011.zync.BuildConfig.IS_NEW_ARCHITECTURE_ENABLED;

  public static final boolean IS_EDGE_TO_EDGE_ENABLED =
      com.bq011.zync.BuildConfig.IS_EDGE_TO_EDGE_ENABLED;
}

