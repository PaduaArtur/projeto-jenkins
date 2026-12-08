'use strict';

exports.conflito = (a, b) => a.dia === b.dia && a.inicio <= b.fim && b.inicio <= a.fim;
