import * as peleaModel from './model.js';
import { parsePagination } from '../eventos/model.js';

export async function getPeleas(query = {}) {
  return peleaModel.getAllPeleas(parsePagination(query));
}
