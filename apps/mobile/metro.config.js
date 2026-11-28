// Metro no monorepo: o Expo SDK detecta workspaces automaticamente.
const { getDefaultConfig } = require('expo/metro-config');

module.exports = getDefaultConfig(__dirname);
