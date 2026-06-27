import { useRouter } from 'expo-router';
import { Placeholder } from '@/components/placeholder';

export default function Screen() {
  const router = useRouter();
  return (
    <Placeholder
      title={"We plan the whole night"}
      note={"Budget, vote, book — all handled. Just show up."}
      icon="map"
      cta={"Next"}
      onCta={() => router.push("/welcome-panel-4")}
      back={false}
    />
  );
}
