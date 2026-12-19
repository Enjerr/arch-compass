# ArchCompass — Asistente Multimodal de Decisiones de Arquitectura & FinOps

Aplicación web interactiva, **100% client-side**, diseñada para guiar decisiones de arquitectura de software, visualizar trade-offs en tiempo real, detectar sobreingeniería, generar diagramas C4 dinámicos y estimar presupuestos **CAPEX/OPEX** listos para exportar como **ADR (Architecture Decision Record)**.

- **Demo en vivo:** [https://enjerr.github.io/arch-compass/](https://enjerr.github.io/arch-compass/)

---

## Características Principales

1. **Árbol de Decisiones Expansivo y Paralelo:**
   - Parte del nodo raíz **Nuevo Proyecto** y se expande en 5 niveles obligatorios: *Tipo de Producto*, *Requisitos Funcionales*, *Rendimiento y Caché*, *Datos y Persistencia* y *Contexto Operativo*.
   - Permite combinar múltiples ramas en paralelo con desbloqueo contextual (p. ej., activar IA/LLMs sugiere pipeline RAG y Base de Datos Vectorial).
2. **Interruptor Dual: Modo Cliente vs. Modo Arquitecto:**
   - Traduce instantáneamente cada nodo, tooltip y explicación entre lenguaje orientado a negocio (*"Inicio de sesión con Google"*) y vocabulario técnico (*"OAuth2 / OIDC + JWT"*).
3. **Detector de Conflictos y Sobreingeniería:**
   - Evalúa combinaciones incompatibles en vivo (p. ej. *Equipo 1-2 devs + Microservicios*, *Presupuesto ajustado + Sub-50ms Multi-región*, *Sin caché + Alta concurrencia + BD Relacional*) y propone mitigaciones concretas.
4. **Diagrama C4 Dinámico (SVG):**
   - Muta en tiempo real mostrando clientes, CDN/Edge, API Gateway, Caché Redis, Colas/Workers, LLM Gateway y motores de bases de datos activos.
5. **Estimador Dinámico FinOps:**
   - Calcula rango orientativo de esfuerzo (semanas/meses y perfiles), **CAPEX** inicial (€), **OPEX** cloud mensual (€/mes) y barras de impacto (*Complejidad Operativa*, *Rendimiento*, *Time-to-Market*, *Coste de Mantenimiento*).
6. **Escenarios Preconfigurados & Exportación ADR:**
   - Carga rápida de casos reales (*MVP SaaS con IA*, *E-commerce Alto Tráfico*, *Fintech Transaccional*) y exportación directa a Markdown (`.md`) con firma automática.

---

## Cómo Funciona el Motor de Decisiones

- `src/data/decisionTree.ts`: Define los nodos, niveles, grupos de exclusión mutua, vocabulario dual, pros/contras, trade-offs y pesos de esfuerzo/coste.
- `src/engine/recommender.ts`: Ejecuta `analyzeArchitecture(selectedIds)` en cada cambio de estado para inferir el stack principal y alternativo, patrón arquitectónico, alertas de conflicto, métricas FinOps y el documento ADR.

---

## Instalación y Uso Local

```bash
# 1. Instalar dependencias
npm install

# 2. Iniciar servidor de desarrollo
npm run dev

# 3. Compilar para producción (genera dist/)
npm run build
```

---

## Despliegue en GitHub Pages

El proyecto incluye `base: './'` en `vite.config.ts` y el workflow `.github/workflows/deploy.yml`.  
Al hacer `push` a la rama `main` (con GitHub Pages configurado en **Settings → Pages → Source: GitHub Actions**), la aplicación se compila y publica automáticamente.

---

## Autor

- **Nombre:** Enmanuel Jesús Ramos Rozalén (`Enjerr`)
- **GitHub:** [https://github.com/Enjerr](https://github.com/Enjerr)
- **LinkedIn:** [https://www.linkedin.com/in/enmanuel-jesus-ramos-rozalen-5948a5ba](https://www.linkedin.com/in/enmanuel-jesus-ramos-rozalen-5948a5ba)

---

## Derechos de Autor y Licencia

Copyright (c) 2026 **Enmanuel Jesús Ramos Rozalén (Enjerr)**. **Todos los derechos reservados.**

La interfaz web, el sistema de diseño visual, el árbol de decisiones, el motor FinOps/conflictos, el diagrama C4 dinámico y el Blueprint de Construcción son obra original del autor. Consulta [LICENSE](LICENSE) y [NOTICE](NOTICE) para más detalles y atribuciones de librerías open-source (React, Vite, Tailwind CSS, Lucide Icons, TypeScript).
