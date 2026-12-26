import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.xianyu.workbench',
  appName: '闲鱼工作台',
  webDir: 'dist',
  backgroundColor: '#F5F6FA',
  ios: {
    contentInset: 'never',
    scheme: 'capacitor'
  },
  plugins: {
    StatusBar: {
      style: 'LIGHT',
      backgroundColor: '#FFD500'
    },
    SplashScreen: {
      launchShowDuration: 500,
      backgroundColor: '#FFD500',
      showSpinner: false,
      splashFullScreen: true,
      splashImmersive: true
    },
    LocalNotifications: {
      smallIcon: 'ic_stat_icon_config_sample',
      iconColor: '#FFD500'
    }
  }
};

export default config;
