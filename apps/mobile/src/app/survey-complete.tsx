import { useRouter } from 'expo-router';
import { Placeholder } from '@/components/placeholder';

export default function Screen() {
  const router = useRouter();
  return (
    <Placeholder
      title={"You’re all set"}
      note={"We’ve got your vibe. Time to find your crew."}
      icon="check-circle"
      cta={"Find my crew"}
      onCta={() => router.replace("/empty-crew-hub")}
      
    />
  );
}
