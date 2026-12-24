import { Redirect } from 'expo-router';

export default function Index() {
  // Skip the intro sequence and take users straight to the landing page.
  return <Redirect href="/landing" />;
}
