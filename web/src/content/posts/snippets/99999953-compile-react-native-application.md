---
title: "Compile Expo React Native application for Android"
description: "A guide to compiling a React Native application built using Expo framework for Android"
pubDate: "2025-05-21"
updatedDate: "2026-12-17"
category: "Snippets"
categorySlug: "snippets"
slug: "compile-expo-react-native-application-for-android"
tags:
    - "android"
    - "react-native"
    - "javascript"
    - "typescript"
keywords:
    - "react-native"
    - "android"
    - "javascript"
    - "typescript"
    - "java"
    - "gradle"
author: "Rehan Haider"
authorSlug: "rehan-haider"
---

[React Native](https://reactnative.dev/docs/getting-started) is one of the most popular if not the most popular tool used to build Android
applications at present and developers typically use [Expo framework](https://docs.expo.dev/get-started/introduction/) to build React Native
applications.

Expo does document local builds. [Create a debug build locally](https://docs.expo.dev/guides/local-app-development/) covers
`npx expo run:android`, which builds a release variant if you add `--variant release`, and
[Create a release build locally](https://docs.expo.dev/guides/local-app-production/) covers signing a release build for Google Play.

In this guide, we will see how to compile your Expo React Native application for Android.

You need the following to complete this guide:

1. Setup a React Native application using Expo framework.
2. Install Android SDK
3. Install Java JDK
4. Configure Android SDK and Java JDK in your system environment variables
5. Build the React Native app

## 1. Setup a React Native application using Expo framework

If you have not already setup a React Native application using Expo framework, you can do so by following the steps below:

1. Open a terminal and run the following command to create an expo project:

```bash
npx create-expo-app@latest
```

## 2. Install Android SDK

You can install Android SDK using [these instructions](https://developer.android.com/studio).

## 3. Install Java JDK

You can install Java JDK using the following command:

```bash
sudo apt install openjdk-17-jdk
```

## 4. Configure Android SDK and Java JDK in your system environment variables

Add the below lines to your `~/.bashrc` file:

```bash
export ANDROID_HOME=$HOME/Android/Sdk
export PATH=$PATH:$ANDROID_HOME/emulator
export PATH=$PATH:$ANDROID_HOME/platform-tools
```

`$HOME/Android/Sdk` is the SDK location on Linux. On macOS, it is `$HOME/Library/Android/sdk`, so use
`export ANDROID_HOME=$HOME/Library/Android/sdk` instead, and add the lines to `~/.zprofile` or `~/.zshrc` if you use zsh. If your SDK is
somewhere else, set `ANDROID_HOME` to that folder. These paths come from the
[React Native environment setup guide](https://reactnative.dev/docs/set-up-your-environment).

Then load the changes into your current shell and check that the variable is set. If you added the lines to `~/.zprofile` or `~/.zshrc`
instead, run `source` on that file in place of `~/.bashrc`:

```bash
source ~/.bashrc
echo $ANDROID_HOME
```

## 5. Build the React Native app

1. First start the prebuild process by running the following command:

```bash
npx expo prebuild
```

2. Now navigate to the `android` directory:

```bash
cd android
```

3. Now run the following command to build the app:

```bash
./gradlew assembleRelease
```

4. The compiled APK file, `app-release.apk`, will be available in the `android/app/build/outputs/apk/release` directory.

## Sign the release build for Google Play

The APK you just built is signed, but with a debug key rather than a key of your own. `npx expo prebuild` generates
`android/app/build.gradle` with the `release` build type using the debug signing config:

```groovy
signingConfigs {
    debug {
        storeFile file('debug.keystore')
        storePassword 'android'
        keyAlias 'androiddebugkey'
        keyPassword 'android'
    }
}
buildTypes {
    // ...
    release {
        // Caution! In production, you need to generate your own keystore file.
        // see https://reactnative.dev/docs/signed-apk-android.
        signingConfig signingConfigs.debug
        // ...
    }
}
```

`android/app/debug.keystore` is the same file that ships in Expo's project template, so every project gets the same debug key. That's fine
for installing the APK on your own devices to test it, but Google Play
[doesn't accept apps signed with a debug certificate](https://developer.android.com/studio/publish/app-signing). Google Play also requires
new apps to be published as an [Android App Bundle](https://developer.android.com/guide/app-bundle) (`.aab`) rather than an APK.

To build a release you can upload to Google Play, follow Expo's
[Create a release build locally](https://docs.expo.dev/guides/local-app-production/) guide. It creates an upload key with `keytool`, adds a
`release` signing config to `android/app/build.gradle`, and builds an `.aab` with `./gradlew app:bundleRelease`.

<!-- prettier-ignore -->
!!! warning
    Expo generates the `android` directory. If you later run `npx expo prebuild --clean`, it deletes and regenerates the directory, so you lose your signing changes and any upload keystore you moved into `android/app`. Keep a copy of the keystore outside the `android` directory.
