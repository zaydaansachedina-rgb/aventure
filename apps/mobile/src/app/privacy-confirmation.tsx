import { useRouter } from 'expo-router';
import { Placeholder } from '@/components/placeholder';

export default function Screen() {
  const router = useRouter();
  return (
    <Placeholder
      title={"Quick agreement"}
      note={"Confirm the privacy policy and terms to continue."}
      icon="shield"
      cta={"Agree & continue"}
      onCta={() => router.push("/survey-intro")}
      
    />
  );
}
