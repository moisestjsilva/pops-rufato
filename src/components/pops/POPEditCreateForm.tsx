import React, { useState } from 'react';
import {
  FileText,
  Save,
  Plus,
  Trash2,
  ArrowLeft,
  Clock,
  Upload,
  Image as ImageIcon,
  Camera,
  Link,
  Check,
  ChevronUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  X
} from 'lucide-react';
import { useData } from '../../context/DataContext';
import { useAuth } from '../../context/AuthContext';
import { POP, POPStep, POPStepImage } from '../../types';
import { fileToOptimizedDataUrl, getStepImages } from '../../utils/imageHelper';
import { ImageLightboxModal } from '../common/ImageLightboxModal';

interface POPEditCreateFormProps {
  initialPOP?: POP;
  onSave: () => void;
  onCancel: () => void;
}

export const POPEditCreateForm: React.FC<POPEditCreateFormProps> = ({
  initialPOP,
  onSave,
  onCancel
}) => {
  const { companies, departments, createPOP, updatePOP, createNewPOPVersion } = useData();
  const { currentUser } = useAuth();

  const isEditing = Boolean(initialPOP);

  // Campos essenciais
  const [code, setCode] = useState(initialPOP?.code || `POP-PROD-${Math.floor(100 + Math.random() * 900)}`);
  const [title, setTitle] = useState(initialPOP?.title || '');
  const [departmentId, setDepartmentId] = useState(initialPOP?.department_id || departments[0]?.id || '');

  // Versionamento na edição
  const [isNewVersion, setIsNewVersion] = useState(false);
  const [versionNumber] = useState(
    initialPOP ? String(Number(initialPOP.current_version) + 1).padStart(2, '0') : '01'
  );
  const [changeReason, setChangeReason] = useState(
    initialPOP ? 'Atualização de procedimento.' : 'Elaboração inicial do POP.'
  );

  // Conteúdo existente (preserva dados extras silenciosamente se for edição de POP antigo)
  const initialContent = initialPOP?.versions?.find(v => v.version_number === initialPOP.current_version)?.content;
  const [objective, setObjective] = useState(initialContent?.objective || '');

  // Passo a Passo
  const [steps, setSteps] = useState<POPStep[]>(
    initialContent?.steps || [
      { id: '1', step_number: '1', title: '', description: '' },
      { id: '2', step_number: '2', title: '', description: '' }
    ]
  );

  const [uploadingStepId, setUploadingStepId] = useState<string | null>(null);
  const [draggingStepId, setDraggingStepId] = useState<string | null>(null);
  const [urlInputStepId, setUrlInputStepId] = useState<string | null>(null);
  const [tempUrl, setTempUrl] = useState('');
  const [previewImageModal, setPreviewImageModal] = useState<{ url: string; title: string; caption?: string } | null>(null);

  const handleAddStep = () => {
    const nextIndex = steps.length + 1;
    setSteps([
      ...steps,
      {
        id: String(Date.now()),
        step_number: String(nextIndex),
        title: '',
        description: ''
      }
    ]);
  };

  const handleRemoveStep = (id: string) => {
    setSteps(steps.filter(s => s.id !== id));
  };

  const handleStepChange = (id: string, field: keyof POPStep, value: string) => {
    setSteps(steps.map(s => (s.id === id ? { ...s, [field]: value } : s)));
  };

  const handleMoveStepUp = (index: number) => {
    if (index === 0) return;
    const newSteps = [...steps];
    const temp = newSteps[index];
    newSteps[index] = newSteps[index - 1];
    newSteps[index - 1] = temp;
    setSteps(newSteps);
  };

  const handleMoveStepDown = (index: number) => {
    if (index === steps.length - 1) return;
    const newSteps = [...steps];
    const temp = newSteps[index];
    newSteps[index] = newSteps[index + 1];
    newSteps[index + 1] = temp;
    setSteps(newSteps);
  };

  const handleStepDragOver = (e: React.DragEvent, stepId: string) => {
    e.preventDefault();
    e.stopPropagation();
    if (draggingStepId !== stepId) setDraggingStepId(stepId);
  };

  const handleStepDragLeave = (e: React.DragEvent, stepId: string) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.currentTarget.contains(e.relatedTarget as Node)) return;
    if (draggingStepId === stepId) setDraggingStepId(null);
  };

  const handleStepDrop = (e: React.DragEvent, stepId: string) => {
    e.preventDefault();
    e.stopPropagation();
    setDraggingStepId(null);
    const files = Array.from(e.dataTransfer.files).filter(f => f.type.startsWith('image/'));
    if (files.length > 0) {
      handleImageFilesUpload(stepId, files);
    }
  };

  const handleStepPaste = (e: React.ClipboardEvent, stepId: string) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    const imageFiles: File[] = [];
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.startsWith('image/')) {
        const file = items[i].getAsFile();
        if (file) imageFiles.push(file);
      }
    }
    if (imageFiles.length > 0) {
      e.preventDefault();
      handleImageFilesUpload(stepId, imageFiles);
    }
  };

  const handleImageFilesUpload = async (stepId: string, files: FileList | File[]) => {
    const fileList = Array.from(files);
    if (fileList.length === 0) return;

    try {
      setUploadingStepId(stepId);
      const newImages: POPStepImage[] = [];

      for (let i = 0; i < fileList.length; i++) {
        const file = fileList[i];
        const dataUrl = await fileToOptimizedDataUrl(file);
        newImages.push({
          id: 'img-' + Date.now() + '-' + i + '-' + Math.random().toString(36).substring(2, 6),
          url: dataUrl,
          caption: ''
        });
      }

      setSteps(prev =>
        prev.map(s => {
          if (s.id !== stepId) return s;
          const currentImages = getStepImages(s);
          const combined = [...currentImages, ...newImages];
          return {
            ...s,
            images: combined,
            image_url: combined[0]?.url,
            image_caption: combined[0]?.caption
          };
        })
      );
    } catch (err: any) {
      alert(err.message || 'Erro ao processar imagem.');
    } finally {
      setUploadingStepId(null);
    }
  };

  const handleRemoveStepImage = (stepId: string, imageId: string) => {
    setSteps(prev =>
      prev.map(s => {
        if (s.id !== stepId) return s;
        const currentImages = getStepImages(s);
        const filtered = currentImages.filter(img => img.id !== imageId);
        return {
          ...s,
          images: filtered,
          image_url: filtered[0]?.url,
          image_caption: filtered[0]?.caption
        };
      })
    );
  };

  const handleUpdateStepImageCaption = (stepId: string, imageId: string, caption: string) => {
    setSteps(prev =>
      prev.map(s => {
        if (s.id !== stepId) return s;
        const currentImages = getStepImages(s);
        const updated = currentImages.map(img => (img.id === imageId ? { ...img, caption } : img));
        return {
          ...s,
          images: updated,
          image_caption: updated[0]?.caption
        };
      })
    );
  };

  const handleMoveStepImage = (stepId: string, imgIndex: number, direction: 'prev' | 'next') => {
    setSteps(prev =>
      prev.map(s => {
        if (s.id !== stepId) return s;
        const currentImages = [...getStepImages(s)];
        const targetIndex = direction === 'prev' ? imgIndex - 1 : imgIndex + 1;
        if (targetIndex < 0 || targetIndex >= currentImages.length) return s;
        const temp = currentImages[imgIndex];
        currentImages[imgIndex] = currentImages[targetIndex];
        currentImages[targetIndex] = temp;
        return {
          ...s,
          images: currentImages,
          image_url: currentImages[0]?.url,
          image_caption: currentImages[0]?.caption
        };
      })
    );
  };

  const handleApplyUrl = (stepId: string) => {
    if (!tempUrl.trim()) return;
    const newImg: POPStepImage = {
      id: 'img-url-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6),
      url: tempUrl.trim(),
      caption: ''
    };

    setSteps(prev =>
      prev.map(s => {
        if (s.id !== stepId) return s;
        const currentImages = getStepImages(s);
        const combined = [...currentImages, newImg];
        return {
          ...s,
          images: combined,
          image_url: combined[0]?.url,
          image_caption: combined[0]?.caption
        };
      })
    );
    setUrlInputStepId(null);
    setTempUrl('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const defaultCompanyId = initialPOP?.company_id || companies[0]?.id || 'comp-1';
    const defaultResponsible = initialPOP?.responsible_name || currentUser?.full_name || 'Responsável';
    const defaultClassification = initialPOP?.classification || 'Operacional';
    const defaultReviewMonths = initialPOP?.review_period_months || 12;
    const defaultAssignedDepts = initialPOP?.assigned_department_ids?.length
      ? initialPOP.assigned_department_ids
      : departmentId
      ? [departmentId]
      : [];
    const defaultAssignedPositions = initialPOP?.assigned_position_ids || [];

    const versionContent = {
      objective: objective.trim() || title.trim(),
      application: initialContent?.application || '',
      responsibilities: initialContent?.responsibilities || '',
      materials: initialContent?.materials || '',
      steps,
      risks_and_care: initialContent?.risks_and_care || '',
      related_documents: initialContent?.related_documents || '',
      attachments: initialContent?.attachments || []
    };

    if (isEditing && initialPOP) {
      updatePOP(
        initialPOP.id,
        {
          code,
          title,
          company_id: defaultCompanyId,
          department_id: departmentId,
          responsible_name: defaultResponsible,
          classification: defaultClassification,
          review_period_months: defaultReviewMonths,
          assigned_department_ids: defaultAssignedDepts,
          assigned_position_ids: defaultAssignedPositions
        },
        isNewVersion ? undefined : versionContent,
        currentUser
      );

      if (isNewVersion) {
        createNewPOPVersion(initialPOP.id, versionNumber, changeReason, versionContent, currentUser);
      }
    } else {
      createPOP(
        {
          code,
          title,
          company_id: defaultCompanyId,
          department_id: departmentId,
          responsible_name: defaultResponsible,
          classification: defaultClassification,
          review_period_months: defaultReviewMonths,
          status: 'rascunho'
        },
        versionContent,
        defaultAssignedDepts,
        defaultAssignedPositions,
        currentUser
      );
    }

    onSave();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5 max-w-4xl mx-auto pb-12">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100"
            title="Voltar"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h2 className="font-extrabold text-slate-900 text-lg">
              {isEditing ? `Editar POP: ${initialPOP?.code}` : 'Criar Novo POP'}
            </h2>
            <p className="text-xs text-slate-500">
              {isEditing
                ? 'Atualize as informações ou os passos do procedimento'
                : 'Preencha o título, escolha o setor e descreva o passo a passo'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="px-5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm flex items-center gap-1.5"
          >
            <Save className="w-4 h-4" />
            Salvar POP
          </button>
        </div>
      </div>

      {/* Versioning Switch if editing */}
      {isEditing && (
        <div className="bg-amber-50 p-4 rounded-xl border border-amber-200 space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-bold text-xs text-amber-950 flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-600" />
              Versão do Procedimento
            </span>
            <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-amber-900">
              <input
                type="checkbox"
                checked={isNewVersion}
                onChange={e => setIsNewVersion(e.target.checked)}
                className="w-4 h-4 text-amber-600 rounded-xs border-amber-300 focus:ring-amber-500"
              />
              Gerar Nova Versão (V{versionNumber})
            </label>
          </div>

          {isNewVersion && (
            <div className="pt-2 border-t border-amber-200 text-xs">
              <label className="block font-bold text-amber-900 mb-1">O que mudou nesta versão?</label>
              <input
                type="text"
                value={changeReason}
                onChange={e => setChangeReason(e.target.value)}
                required
                placeholder="Ex: Atualização da tela de conferência no Passo 2"
                className="w-full text-xs p-2.5 rounded-lg border border-amber-300 bg-white"
              />
            </div>
          )}
        </div>
      )}

      {/* Bloco 1: Informações Básicas */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <h3 className="font-bold text-slate-900 text-sm border-b border-slate-100 pb-2 flex items-center gap-2">
          <FileText className="w-4 h-4 text-blue-600" />
          1. Informações Básicas
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 text-xs">
          <div className="sm:col-span-2">
            <label className="block font-semibold text-slate-700 mb-1">Título do Procedimento *</label>
            <input
              type="text"
              value={title}
              onChange={e => setTitle(e.target.value)}
              required
              className="w-full p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-500"
              placeholder="Ex: Conferência de Nota Fiscal de Entrada"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Setor *</label>
            <select
              value={departmentId}
              onChange={e => setDepartmentId(e.target.value)}
              required
              className="w-full p-2.5 rounded-lg border border-slate-300 bg-white"
            >
              {departments.map(d => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Código *</label>
            <input
              type="text"
              value={code}
              onChange={e => setCode(e.target.value)}
              required
              className="w-full p-2.5 rounded-lg border border-slate-300 bg-slate-50 focus:bg-white focus:ring-2 focus:ring-blue-500"
              placeholder="POP-PROD-001"
            />
          </div>
        </div>

        <div className="text-xs">
          <label className="block font-semibold text-slate-700 mb-1">Objetivo (Opcional)</label>
          <textarea
            value={objective}
            onChange={e => setObjective(e.target.value)}
            rows={2}
            className="w-full p-2.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-500"
            placeholder="Resumo rápido de para que serve este procedimento..."
          />
        </div>
      </div>

      {/* Bloco 2: Passo a Passo */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2">
          <h3 className="font-bold text-slate-900 text-sm">2. Passo a Passo</h3>
          <button
            type="button"
            onClick={handleAddStep}
            className="text-xs font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1 bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded-lg transition-colors"
          >
            <Plus className="w-3.5 h-3.5" /> Adicionar Passo
          </button>
        </div>

        <div className="space-y-4">
          {steps.map((step, idx) => {
            const isStepDragging = draggingStepId === step.id;
            const stepImages = getStepImages(step);
            const hasImages = stepImages.length > 0;

            return (
              <div
                key={step.id}
                onDragOver={e => handleStepDragOver(e, step.id)}
                onDragLeave={e => handleStepDragLeave(e, step.id)}
                onDrop={e => handleStepDrop(e, step.id)}
                onPaste={e => handleStepPaste(e, step.id)}
                tabIndex={0}
                className={`p-4 rounded-xl border transition-all duration-150 space-y-3 relative outline-none ${
                  isStepDragging
                    ? 'bg-blue-50/95 border-2 border-dashed border-blue-500 shadow-md ring-2 ring-blue-300'
                    : 'bg-slate-50 border-slate-200 hover:border-slate-300'
                }`}
              >
                {isStepDragging && (
                  <div className="p-2.5 rounded-lg bg-blue-600 text-white text-xs font-bold text-center flex items-center justify-center gap-2 animate-pulse shadow-sm pointer-events-none">
                    <Upload className="w-4 h-4" />
                    Solte a imagem aqui para adicionar no Passo {step.step_number || idx + 1}!
                  </div>
                )}

                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-1">
                    <div className="flex flex-col gap-0.5">
                      <button
                        type="button"
                        onClick={() => handleMoveStepUp(idx)}
                        disabled={idx === 0}
                        title="Mover passo para cima"
                        className="p-0.5 rounded text-slate-400 hover:text-blue-600 disabled:opacity-20 hover:bg-slate-200"
                      >
                        <ChevronUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMoveStepDown(idx)}
                        disabled={idx === steps.length - 1}
                        title="Mover passo para baixo"
                        className="p-0.5 rounded text-slate-400 hover:text-blue-600 disabled:opacity-20 hover:bg-slate-200"
                      >
                        <ChevronDown className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <input
                      type="text"
                      value={step.step_number}
                      onChange={e => handleStepChange(step.id, 'step_number', e.target.value)}
                      className="w-14 p-2 text-xs font-bold rounded-lg border border-slate-300 text-center bg-white"
                      title="Número do passo"
                    />
                    <input
                      type="text"
                      value={step.title}
                      onChange={e => handleStepChange(step.id, 'title', e.target.value)}
                      placeholder={`Título do passo ${idx + 1} (ex: Conferir chave de acesso)`}
                      className="flex-1 p-2 text-xs font-semibold rounded-lg border border-slate-300 bg-white"
                    />
                  </div>
                  {steps.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveStep(step.id)}
                      className="text-rose-600 hover:text-rose-800 p-1.5 hover:bg-rose-50 rounded-lg"
                      title="Excluir este passo"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <textarea
                  value={step.description}
                  onChange={e => handleStepChange(step.id, 'description', e.target.value)}
                  rows={2}
                  placeholder="Explique o que deve ser feito neste passo..."
                  className="w-full p-2.5 text-xs rounded-lg border border-slate-300 bg-white"
                />

                {/* Imagens do Passo */}
                <div
                  className={`rounded-xl border transition-all ${
                    hasImages
                      ? 'p-3.5 bg-white border-slate-200 space-y-3'
                      : 'p-3 bg-white/80 border-dashed border-slate-300 space-y-2'
                  }`}
                >
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-2">
                      {hasImages ? (
                        <ImageIcon className="w-4 h-4 text-blue-600 shrink-0" />
                      ) : (
                        <Camera className="w-4 h-4 text-blue-600 shrink-0" />
                      )}
                      <span className="text-xs font-bold text-slate-700">
                        Imagens deste passo
                      </span>
                      <span className="px-2 py-0.5 text-[10px] font-medium rounded-full bg-slate-100 text-slate-600 border border-slate-200">
                        {hasImages ? `${stepImages.length} anexada(s)` : 'Arraste uma foto ou cole com Ctrl+V'}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap">
                      <label className="text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 px-3 py-1.5 rounded-lg cursor-pointer flex items-center gap-1.5 shadow-xs transition-colors">
                        <Upload className="w-3.5 h-3.5" />
                        {uploadingStepId === step.id
                          ? 'Processando...'
                          : hasImages
                          ? '+ Adicionar Imagem'
                          : 'Enviar Imagem'}
                        <input
                          type="file"
                          multiple
                          accept="image/*"
                          className="hidden"
                          disabled={uploadingStepId === step.id}
                          onChange={e => {
                            if (e.target.files && e.target.files.length > 0) {
                              handleImageFilesUpload(step.id, e.target.files);
                              e.target.value = '';
                            }
                          }}
                        />
                      </label>

                      <button
                        type="button"
                        onClick={() => {
                          if (urlInputStepId === step.id) {
                            setUrlInputStepId(null);
                          } else {
                            setUrlInputStepId(step.id);
                            setTempUrl('');
                          }
                        }}
                        className="text-xs font-semibold text-slate-600 hover:text-slate-800 bg-white hover:bg-slate-100 border border-slate-200 px-2.5 py-1.5 rounded-lg flex items-center gap-1 transition-colors"
                      >
                        <Link className="w-3.5 h-3.5 text-slate-500" />
                        Link
                      </button>
                    </div>
                  </div>

                  {urlInputStepId === step.id && (
                    <div className="flex items-center gap-2 p-2 bg-slate-50 rounded-lg border border-blue-200">
                      <input
                        type="url"
                        value={tempUrl}
                        onChange={e => setTempUrl(e.target.value)}
                        placeholder="Cole aqui o link da imagem (https://...)"
                        className="flex-1 p-1.5 text-xs rounded-md border border-slate-300 bg-white"
                      />
                      <button
                        type="button"
                        onClick={() => handleApplyUrl(step.id)}
                        className="px-3 py-1.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-md flex items-center gap-1 shrink-0"
                      >
                        <Check className="w-3.5 h-3.5" /> Adicionar
                      </button>
                      <button
                        type="button"
                        onClick={() => setUrlInputStepId(null)}
                        className="p-1.5 text-xs text-slate-400 hover:text-slate-600 rounded-md"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}

                  {hasImages && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                      {stepImages.map((img, imgIdx) => (
                        <div
                          key={img.id || imgIdx}
                          className="bg-slate-50 rounded-xl border border-slate-200 p-2.5 flex flex-col justify-between space-y-2 hover:border-blue-300 transition-colors"
                        >
                          <div className="relative bg-white rounded-lg overflow-hidden border border-slate-200 h-36 flex items-center justify-center">
                            <img
                              src={img.url}
                              alt={img.caption || `Foto ${imgIdx + 1}`}
                              className="max-h-full max-w-full object-contain cursor-pointer"
                              onClick={() =>
                                setPreviewImageModal({
                                  url: img.url,
                                  title: `${step.step_number} - ${step.title} (Foto ${imgIdx + 1})`,
                                  caption: img.caption
                                })
                              }
                              title="Clique para ampliar"
                            />
                            <div className="absolute top-1.5 left-1.5 bg-slate-900/80 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                              Foto {imgIdx + 1} de {stepImages.length}
                            </div>

                            <div className="absolute top-1.5 right-1.5 flex items-center gap-1 bg-slate-900/85 p-0.5 rounded-md">
                              <button
                                type="button"
                                disabled={imgIdx === 0}
                                onClick={() => handleMoveStepImage(step.id, imgIdx, 'prev')}
                                className="p-1 text-slate-300 hover:text-white disabled:opacity-20 rounded"
                                title="Mover para esquerda"
                              >
                                <ChevronLeft className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={imgIdx === stepImages.length - 1}
                                onClick={() => handleMoveStepImage(step.id, imgIdx, 'next')}
                                className="p-1 text-slate-300 hover:text-white disabled:opacity-20 rounded"
                                title="Mover para direita"
                              >
                                <ChevronRight className="w-3.5 h-3.5" />
                              </button>
                              <div className="w-px h-3 bg-white/20 mx-0.5" />
                              <button
                                type="button"
                                onClick={() => handleRemoveStepImage(step.id, img.id)}
                                className="p-1 text-rose-300 hover:text-rose-100 hover:bg-rose-600/70 rounded transition-colors"
                                title="Remover foto"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          <input
                            type="text"
                            value={img.caption || ''}
                            onChange={e => handleUpdateStepImageCaption(step.id, img.id, e.target.value)}
                            placeholder="Legenda opcional da foto..."
                            className="w-full p-1.5 text-xs rounded-lg border border-slate-300 bg-white focus:ring-1 focus:ring-blue-500"
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <button
          type="button"
          onClick={handleAddStep}
          className="w-full py-2.5 border-2 border-dashed border-slate-300 hover:border-blue-400 hover:bg-blue-50/50 text-slate-600 hover:text-blue-700 font-semibold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-colors"
        >
          <Plus className="w-4 h-4" /> Adicionar mais um passo
        </button>
      </div>

      {/* Bottom Save Bar */}
      <div className="flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
        >
          Cancelar
        </button>
        <button
          type="submit"
          className="px-6 py-2.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm flex items-center gap-1.5"
        >
          <Save className="w-4 h-4" />
          Salvar Procedimento
        </button>
      </div>

      {/* Fullscreen image preview lightbox */}
      {previewImageModal && (
        <ImageLightboxModal
          image={previewImageModal}
          onClose={() => setPreviewImageModal(null)}
        />
      )}
    </form>
  );
};
