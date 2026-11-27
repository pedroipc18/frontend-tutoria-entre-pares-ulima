import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export function Footer() {
  const { isCoordinator } = useAuth();

  return (
    <footer className="mt-auto bg-[#1C1B2E] text-white/75 border-t border-white/10">
      <div className="w-full max-w-[1720px] mx-auto px-5 md:px-10 xl:px-14 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-[13px]">
        <p className="text-center sm:text-left">
          {isCoordinator
            ? 'Panel del coordinador · Programa de Tutorías entre Pares · Universidad de Lima'
            : 'Programa de Tutorías entre Pares · Universidad de Lima'}
        </p>

        <div className="flex flex-wrap items-center justify-center gap-5">
          {isCoordinator ? (
            <>
              <span className="text-white/65">Reglamento del programa</span>
              <span className="text-white/65">Soporte interno</span>
            </>
          ) : (
            <>
              <Link to="/directorio" className="hover:text-white transition-colors">
                Directorio
              </Link>
              <Link to="/#como-funciona" className="hover:text-white transition-colors">
                Cómo funciona
              </Link>
              <Link to="/ranking" className="hover:text-white transition-colors">
                Ranking
              </Link>
              <span className="text-white/65">Términos del programa</span>
            </>
          )}
          <a
            href="mailto:tutorias@ulima.edu.pe"
            className="hover:text-white transition-colors font-medium"
          >
            tutorias@ulima.edu.pe
          </a>
        </div>
      </div>
    </footer>
  );
}
