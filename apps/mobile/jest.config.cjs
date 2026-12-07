module.exports={
 preset:'jest-expo',
 testMatch:['<rootDir>/test/**/*.test.ts','<rootDir>/test/**/*.test.tsx'],
 setupFiles:['<rootDir>/test/env.cjs'],
 setupFilesAfterEnv:['<rootDir>/test/setup.ts'],
 // Keep Expo's normal native transforms and compile the fixed ESM decoder.
 transformIgnorePatterns:[
  '/node_modules/(?!(decode-uri-component-upstream|.pnpm|react-native|@react-native|@react-native-community|expo|@expo|@expo-google-fonts|react-navigation|@react-navigation|@sentry/react-native|native-base))',
  '/node_modules/react-native-reanimated/plugin/'
 ],
 clearMocks:true
};
