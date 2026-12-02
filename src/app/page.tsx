import { BagProvider } from "../components/bag";
import { Wardrobe } from "../components/wardrobe";

export default function Page() {
  return (
    <BagProvider>
      <main>
        <Wardrobe />
      </main>
    </BagProvider>
  );
}
