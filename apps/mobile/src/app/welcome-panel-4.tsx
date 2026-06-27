import { useRouter } from 'expo-router';
import { Placeholder } from '@/components/placeholder';

export default function Screen() {
  const router = useRouter();
  return (
    <Placeholder
      title={"Then relive it"}
      note={"Photos, memories and a shareable recap after every quest."}
      icon="image"
      cta={"Get started"}
      onCta={() => router.push("/auth")}
      back={false}
    />
  );
}
