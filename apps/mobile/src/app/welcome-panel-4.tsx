import { Redirect } from 'expo-router';

// The welcome slideshow is now a single self-contained pager in welcome-panel-1.
// This route is kept only so any deep link resolves; it bounces to the slideshow.
export default function WelcomePanel4() {
  return <Redirect href="/welcome-panel-1" />;
}
