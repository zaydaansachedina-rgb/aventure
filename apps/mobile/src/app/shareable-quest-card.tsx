import { useRouter } from 'expo-router';
import { Placeholder } from '@/components/placeholder';

export default function Screen() {
  const router = useRouter();
  return (
    <Placeholder
      title={"Share your quest"}
      note={"Auto-made card for Instagram & TikTok."}
      icon="share-2"
      cta={"Share"}
      onCta={() => router.push("/budget-settlement")}
      
    />
  );
}
