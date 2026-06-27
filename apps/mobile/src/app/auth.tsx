import { useRouter } from 'expo-router';
import { Placeholder } from '@/components/placeholder';

export default function Screen() {
  const router = useRouter();
  return (
    <Placeholder
      title={"Welcome"}
      note={"Continue with Apple, Google, or an email link."}
      icon="log-in"
      cta={"Continue with Apple"}
      onCta={() => router.push("/your-details")}
      back={false}
    />
  );
}
