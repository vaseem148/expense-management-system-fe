import { Txt } from '@/design';

const arabic = /[\u0600-\u06ff]/;

/** The head of a receipt: the shop in capitals, printed. Arabic has no capitals and keeps the type of the app. */
export function ShopName({
  name,
  unsure = false,
  faint = false,
}: {
  name: string;
  unsure?: boolean;
  faint?: boolean;
}) {
  return (
    <Txt
      variant="heading"
      align="center"
      tone={unsure ? 'on-marker' : faint ? 'muted' : 'ink'}
      style={arabic.test(name) ? null : { fontFamily: 'Azeret-700', textTransform: 'uppercase' }}
    >
      {name}
    </Txt>
  );
}
