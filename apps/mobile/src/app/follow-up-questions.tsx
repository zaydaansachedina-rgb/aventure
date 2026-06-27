import { useRouter } from 'expo-router';
import { Placeholder } from '@/components/placeholder';

export default function Screen() {
  const router = useRouter();
  return (
    <Placeholder
      title={"A few details"}
      note={"Dietary needs, sizing or accessibility — private to you."}
      icon="clipboard"
      cta={"Submit"}
      onCta={() => router.push("/waiting-room")}
      
    />
  );
}
