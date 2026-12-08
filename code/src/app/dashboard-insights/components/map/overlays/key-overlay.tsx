
"use client";

import { useLanguage } from "@/components/LanguageContext";

type KeyProps = {
  currentMap: string;
};

export default function KeyOverlay({ currentMap }: KeyProps) {
  const { language } = useLanguage();
  const es = language === "es";
  return (
    <div
      className="border-t-2 border-[#FF9700] h-auto bg-neutral-200 text-sm py-1 px-2"
      data-testid="legend-key"
    >
      <h1 className="mb-1 text-lg">{es ? "Leyenda" : "Legend"}</h1>

      <div className="flex flex-wrap items-center gap-y-1 gap-x-3">
        {/* Shared map features */}
        <div className="flex gap-1 items-center">
          <div className="w-6 h-6 shrink-0 bg-neutral-300 rounded-full border-dashed border-2 border-black" />
          <span>{es ? "Área Seleccionada" : "Selected Area"}</span>
        </div>

        <div className="flex gap-1 items-center">
          <div
            className="w-6 h-6 shrink-0 bg-[#72e3ad99] rounded-full"
            data-testid="legend-unique-households-swatch"
          />
          <span>{es ? "Domicilios Únicos Atendidos" : "Unique Households Served"}</span>
        </div>

        {/* School map */}
        {currentMap === "school" && (
          <>
            <div className="flex gap-1 items-center">
              <img
                src="/marker-school-filled.png"
                alt="Single School"
                className="w-6 h-6 shrink-0 object-contain"
              />
              <span>{es ? "Escuela Individual" : "Single School"}</span>
            </div>

            <div className="flex gap-1 items-center">
              <div className="w-6 h-6 shrink-0 bg-[#8c201b] rounded-full border-2 border-white flex items-center justify-center">
                <span className="text-xs font-bold leading-none text-white">#</span>
              </div>
              <span>{es ? "Clúster de Escuelas" : "School Cluster"}</span>
            </div>

            <div className="flex gap-1 items-center">
              <div className="w-7 h-7 shrink-0 rounded-full border-[3px] border-[#1d3b32] flex items-center justify-center">
                <img
                  src="/marker-school-filled.png"
                  alt="Selected School"
                  className="w-5 h-5 shrink-0 object-contain"
                />
              </div>
              <span>{es ? "Escuela Seleccionada" : "Selected School"}</span>
            </div>

            <div className="flex gap-1 items-center">
              <div className="w-6 h-6 shrink-0 bg-[#4277e841] rounded-full border-2 border-[#2563eb]" />
              <span>{es ? "Zona de Impacto de la Escuela" : "School Impact Zone"}</span>
            </div>
          </>
        )}

        {/* Pantry map */}
        {currentMap === "pantry" && (
          <>
            <div className="flex gap-1 items-center">
              <img src="/marker-pantry-filled.png" alt="" className="w-6 h-6 shrink-0 object-contain" />
              <span>{es ? "Despensa" : "Food Pantry"}</span>
            </div>

              <div className="flex gap-1 items-center">
                <div className="w-6 h-6 shrink-0 bg-[#b00b58] rounded-full border-2 border-white flex items-center justify-center">
                  <span className="text-xs font-bold leading-none text-white">#</span>
                </div>
                <span>{es ? "Clúster de Pantries" : "Pantry Cluster"}</span>
              </div>

            <div className="flex gap-1 items-center">
              <div className="w-7 h-7 shrink-0 rounded-full border-[3px] border-[#1d3b32] flex items-center justify-center">
                <img src="/marker-pantry-filled.png" alt="" className="w-5 h-5 shrink-0 object-contain" />
              </div>
              <span>{es ? "Despensa Seleccionada" : "Selected Pantry"}</span>
            </div>

            <div className="flex gap-1 items-center">
              <div className="w-6 h-6 shrink-0 bg-[#4277e841] rounded-full border-2 border-[#2563eb]" />
              <span>{es ? "Área de Servicio de la Pantry" : "Pantry Service Area"}</span>
            </div>
          </>
        )}

        {/* Library map */}
        {currentMap === "library" && (
          <>
            <div className="flex gap-1 items-center">
              <img
                src="/marker-library-filled.png"
                alt="Single Library"
                className="w-6 h-6 shrink-0 object-contain"
              />
              <span>{es ? "Biblioteca Individual" : "Single Library"}</span>
            </div>

            <div className="flex gap-1 items-center">
              <div className="w-6 h-6 shrink-0 bg-[#15613e] rounded-full border-2 border-white flex items-center justify-center">
                <span className="text-xs font-bold leading-none text-white">#</span>
              </div>
              <span>{es ? "Clúster de Bibliotecas" : "Library Cluster"}</span>
            </div>

            <div className="flex gap-1 items-center">
              <div className="w-7 h-7 shrink-0 rounded-full border-[3px] border-[#1d3b32] flex items-center justify-center">
                <img
                  src="/marker-library-filled.png"
                  alt="Selected Library"
                  className="w-5 h-5 shrink-0 object-contain"
                />
              </div>
              <span>{es ? "Biblioteca Seleccionada" : "Selected Library"}</span>
            </div>

            <div className="flex gap-1 items-center">
              <div className="w-6 h-6 shrink-0 bg-[#4277e841] rounded-full border-2 border-[#2563eb]" />
              <span>{es ? "Zona de Impacto de la Biblioteca" : "Library Impact Zone"}</span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
