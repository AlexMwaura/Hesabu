import { LoginForm } from "./LoginForm";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ expired?: string }> }) {
  const { expired } = await searchParams;
  return (
    <main>
      <div className="card login">
        <h1>Hesabu</h1>
        <p className="secondary">See your shop&apos;s day: sales, M-Pesa, stock and deni.</p>
        {expired ? <p className="secondary">Your key is no longer accepted. Sign in again.</p> : null}
        <LoginForm />
      </div>
    </main>
  );
}
