-- Script para adicionar a coluna moderated_by_admin à tabela reviews
-- Execute este script diretamente no seu banco de dados MySQL

ALTER TABLE `reviews` 
ADD COLUMN `moderated_by_admin` TINYINT(1) DEFAULT 0 
COMMENT 'Se a review foi moderada por um administrador';

-- Verificar se a coluna foi adicionada corretamente
DESCRIBE `reviews`;

-- Tornar district_id nullable na tabela produtos
ALTER TABLE `produtos` 
MODIFY COLUMN `district_id` INT NULL;

-- Verificar se a alteração foi aplicada corretamente
DESCRIBE `produtos`;
