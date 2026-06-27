import { useRouter } from 'expo-router';
import { Placeholder } from '@/components/placeholder';

export default function Screen() {
  const router = useRouter();
  return (
    <Placeholder
      title={"Quest cancelled"}
      note={"Not everyone paid in time. Everyone’s been refunded — no names shown."}
      icon="clock"
      cta={"Back to crew"}
      onCta={() => router.replace("/")}
      
    />
  );
}
