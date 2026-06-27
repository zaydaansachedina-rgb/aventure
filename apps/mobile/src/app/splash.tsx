import { useRouter } from 'expo-router';
import { Placeholder } from '@/components/placeholder';

export default function Screen() {
  const router = useRouter();
  return (
    <Placeholder
      title={"Aventure"}
      note={"Your crew. Your quest. Your world."}
      icon="star"
      cta={"Get started"}
      onCta={() => router.push("/welcome-panel-1")}
      back={false}
    />
  );
}
