import { AccountFrame } from "@/features/account/account-frame";

export const metadata = { title: "Mi cuenta" };

export default function AccountLayout({ children }: LayoutProps<"/mi-cuenta">) {
  return <AccountFrame>{children}</AccountFrame>;
}
