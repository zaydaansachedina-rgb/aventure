import { useRouter } from 'expo-router';
import { Placeholder } from '@/components/placeholder';

export default function Screen() {
  const router = useRouter();
  return (
    <Placeholder
      title={"All settled"}
      note={"Unspent budget refunded via Stripe in 2–5 days."}
      icon="dollar-sign"
      cta={"Done"}
      onCta={() => router.replace("/")}
      
    />
  );
}
