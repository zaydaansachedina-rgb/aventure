import { useRouter } from 'expo-router';
import { Placeholder } from '@/components/placeholder';

export default function Screen() {
  const router = useRouter();
  return (
    <Placeholder
      title={"Public crews near you"}
      note={"Same-city crews you’re compatible with."}
      icon="search"
      cta={"Open a crew"}
      onCta={() => router.push("/public-crew-profile")}
      
    />
  );
}
