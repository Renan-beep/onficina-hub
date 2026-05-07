import { useState } from "react";
import { Link } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import Logo from "@/components/Logo";

const Navbar = () => {
  const { session } = useAuth();
  const [open, setOpen] = useState(false);

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 border-b border-border bg-background/80 backdrop-blur-xl">
      <div className="container mx-auto flex h-16 max-w-[1280px] items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2">
          <Logo size="sm" />
        </Link>

        <div className="hidden items-center gap-8 lg:flex">
          <a href="#recursos" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
            Recursos
          </a>
          <a href="#como-funciona" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
            Como funciona
          </a>
          <a href="#planos" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
            Preços
          </a>
        </div>

        <div className="flex items-center gap-3">
          {session ? (
            <Link
              to="/admin"
              className="rounded-full px-4 py-2 text-sm font-semibold text-primary-foreground transition-all hover:brightness-110 sm:px-5 sm:py-2.5"
              style={{ background: 'linear-gradient(180deg, #f97316, #ea580c)' }}
            >
              Acessar painel
            </Link>
          ) : (
            <>
              <Link to="/login" className="hidden text-sm text-foreground transition-colors hover:text-muted-foreground lg:inline-block">
                Entrar
              </Link>
              <Link
                to="/cadastro"
                className="hidden rounded-full px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-all hover:brightness-110 lg:inline-block"
                style={{ background: 'linear-gradient(180deg, #f97316, #ea580c)' }}
              >
                Começar agora
              </Link>
            </>
          )}

          <button
            type="button"
            onClick={() => setOpen(!open)}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-border lg:hidden"
            aria-label="Menu"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="absolute left-0 right-0 top-full flex flex-col gap-3 border-b border-border bg-background p-4 lg:hidden">
          <a href="#recursos" onClick={() => setOpen(false)} className="py-2 text-sm text-muted-foreground">
            Recursos
          </a>
          <a href="#como-funciona" onClick={() => setOpen(false)} className="py-2 text-sm text-muted-foreground">
            Como funciona
          </a>
          <a href="#planos" onClick={() => setOpen(false)} className="py-2 text-sm text-muted-foreground">
            Preços
          </a>
          {!session && (
            <>
              <Link to="/login" onClick={() => setOpen(false)} className="py-2 text-sm text-foreground">
                Entrar
              </Link>
              <Link
                to="/cadastro"
                onClick={() => setOpen(false)}
                className="rounded-xl px-4 py-3 text-center text-sm font-semibold text-primary-foreground"
                style={{ background: 'linear-gradient(180deg, #f97316, #ea580c)' }}
              >
                Começar agora
              </Link>
            </>
          )}
        </div>
      )}
    </nav>
  );
};

export default Navbar;
