## Límite de deployments de Vercel (comprobar antes de cada push)

El plan Hobby permite **100 deployments cada 24 h, sumando todos los proyectos**. Antes de hacer push:

1. `vercel.json` sigue teniendo `"git": { "deploymentEnabled": { "claude/*": false } }`. No lo quites.
2. No subas ni sincronices ramas `claude/*` con `main` si no hace falta.
3. Agrupa cambios en menos commits/pushes a `main`: cada push a `main` = 1 deployment de producción.
4. Si un deploy sale `BLOCKED` en Vercel, es el límite diario: espera, no reintentes en bucle.
