import { useRouter } from 'expo-router';
import { Placeholder } from '@/components/placeholder';

export default function Screen() {
  const router = useRouter();
  return (
    <Placeholder
      title={"Your crew, locked in"}
      note={"Make a crew with your people — or match with a public one."}
      icon="users"
      cta={"Next"}
      onCta={() => router.push("/welcome-panel-3")}
      back={false}
    />
  );
}
