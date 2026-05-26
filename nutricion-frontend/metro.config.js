// https://docs.expo.dev/guides/customizing-metro
const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

// For web builds, redirect react-native → react-native-web and stub native-only internals
const originalResolveRequest = config.resolver.resolveRequest;

config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (platform === 'web') {
    // Redirect top-level react-native imports to react-native-web
    if (moduleName === 'react-native') {
      return {
        filePath: require.resolve('react-native-web'),
        type: 'sourceFile',
      };
    }

    // Stub react-native private interface (used only by native renderer, not react-dom)
    if (
      moduleName.includes('ReactNativePrivateInterface') ||
      moduleName.includes('/ReactPrivate/') ||
      moduleName.includes('BatchedBridge') ||
      moduleName.includes('RCTNetworking') ||
      moduleName.includes('BlobManager')
    ) {
      return {
        filePath: path.resolve(__dirname, 'web-stubs/empty-module-stub.js'),
        type: 'sourceFile',
      };
    }
  }

  if (originalResolveRequest) {
    return originalResolveRequest(context, moduleName, platform);
  }
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
