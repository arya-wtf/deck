import { checkAuth, json } from './_lib.js';

export default function handler(req, res) {
  if (!checkAuth(req, res)) return;
  json(res, 200, {
    owner: process.env.GITHUB_OWNER || '',
    repo: process.env.GITHUB_REPO || '',
    folder: process.env.GITHUB_FOLDER || '',
    branch: process.env.GITHUB_BRANCH || 'main',
    model: process.env.GROWTHCIRCLE_MODEL || '',
  });
}
