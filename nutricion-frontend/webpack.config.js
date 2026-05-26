const path = require('path');
const webpack = require('webpack');
const createExpoWebpackConfigAsync = require('@expo/webpack-config');

module.exports = async function (env, argv) {
  const config = await createExpoWebpackConfigAsync(env, argv);
  const rnScreensWebEntry = path.resolve(
    __dirname,
    'node_modules/react-native-screens/lib/module/index.js'
  );

  config.resolve = config.resolve || {};
  config.resolve.mainFields = ['browser', 'module', 'main'];
  config.resolve.alias = {
    ...(config.resolve.alias || {}),
    'react-native$': 'react-native-web',
    'react-native-screens$': rnScreensWebEntry,
    'react-native-screens/lib/module/index.native': rnScreensWebEntry,
    'react-native-screens/lib/module/index.native.js': rnScreensWebEntry,
    'react-native-screens/src/index': rnScreensWebEntry,
    'react-native-screens/src/index.native': rnScreensWebEntry,
    'react-native-screens/src/index.native.tsx': rnScreensWebEntry,
    '@react-navigation/elements/lib/module/MaskedViewNative': path.resolve(
      __dirname,
      'node_modules/@react-navigation/elements/lib/module/MaskedView.js'
    ),
    '@react-navigation/elements/src/MaskedViewNative': path.resolve(
      __dirname,
      'node_modules/@react-navigation/elements/lib/module/MaskedView.js'
    ),
    'expo/build/Expo.fx.web': path.resolve(__dirname, 'web-stubs/expo-fx-web-stub.js'),
    'expo/build/Expo.fx.web.js': path.resolve(__dirname, 'web-stubs/expo-fx-web-stub.js'),
    'expo/src/Expo.fx.web': path.resolve(__dirname, 'web-stubs/expo-fx-web-stub.js'),
    'expo/src/Expo.fx.web.tsx': path.resolve(__dirname, 'web-stubs/expo-fx-web-stub.js'),
  };
  config.resolve.fallback = {
    ...(config.resolve.fallback || {}),
    crypto: false,
  };
  config.resolve.extensions = [
    '.web.js',
    '.web.ts',
    '.web.tsx',
    '.tsx',
    '.ts',
    '.js',
    '.jsx',
    '.json',
  ];
  config.plugins = config.plugins || [];
  config.plugins.push(
    new webpack.NormalModuleReplacementPlugin(
      /react-native-screens\/lib\/module\/fabric\/.*/,
      path.resolve(__dirname, 'web-stubs/react-native-screens-fabric-stub.js')
    )
  );
  config.plugins.push(
    new webpack.NormalModuleReplacementPlugin(
      /react-native-screens\/src\/fabric\/.*/,
      path.resolve(__dirname, 'web-stubs/react-native-screens-fabric-stub.js')
    )
  );
  config.plugins.push(
    new webpack.NormalModuleReplacementPlugin(
      /expo\/build\/Expo\.fx\.web\.js$/,
      path.resolve(__dirname, 'web-stubs/expo-fx-web-stub.js')
    )
  );
  config.plugins.push(
    new webpack.NormalModuleReplacementPlugin(
      /expo\/src\/Expo\.fx\.web(\.tsx)?$/,
      path.resolve(__dirname, 'web-stubs/expo-fx-web-stub.js')
    )
  );
  config.plugins.push(
    new webpack.NormalModuleReplacementPlugin(
      /react-native\/Libraries\/BatchedBridge\/MessageQueue(\.js)?$/,
      path.resolve(__dirname, 'web-stubs/react-native-message-queue-stub.js')
    )
  );
  config.plugins.push(
    new webpack.NormalModuleReplacementPlugin(/\.\/MessageQueue$/, (resource) => {
      if (
        resource.context &&
        resource.context.includes('node_modules/react-native/Libraries/BatchedBridge')
      ) {
        resource.request = path.resolve(
          __dirname,
          'web-stubs/react-native-message-queue-stub.js'
        );
      }
    })
  );
  config.plugins.push(
    new webpack.NormalModuleReplacementPlugin(/\.\/index\.native$/, (resource) => {
      if (
        resource.context &&
        resource.context.includes('node_modules/react-native-screens/lib/module')
      ) {
        resource.request = path.resolve(
          __dirname,
          'node_modules/react-native-screens/lib/module/index.js'
        );
      }
    })
  );

  return config;
};
