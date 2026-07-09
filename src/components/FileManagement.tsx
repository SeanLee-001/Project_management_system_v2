"use client";

import React, { useState, useEffect } from "react";
import { useTranslations } from "next-intl";
import type { AssetFile } from "@/storage/database/shared/schema";
import { projectManager } from "@/storage/database";

interface FileManagementProps {
  projectId: string | null;
}

export default function FileManagement({ projectId }: FileManagementProps) {
  const t = useTranslations("fileManagement");
  const [files, setFiles] = useState<AssetFile[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingFile, setEditingFile] = useState<AssetFile | null>(null);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [editForm, setEditForm] = useState({
    fileName: "",
    filePath: "",
    description: "",
  });

  useEffect(() => {
    if (projectId) {
      fetchFiles();
    }
  }, [projectId]);

  const fetchFiles = async () => {
    if (!projectId) {
      console.warn("No project ID provided, skipping file fetch");
      return;
    }
    setIsLoading(true);
    try {
      const response = await fetch(`/api/projects/${projectId}/files`);
      if (response.ok) {
        const data = await response.json();
        setFiles(data.files || []);
      } else {
        console.error("Failed to fetch files:", response.statusText);
      }
    } catch (error) {
      console.error("Error fetching files:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!uploadFile) {
      alert(t("pleaseSelectFile"));
      return;
    }

    if (!projectId) {
      alert(t("pleaseSelectProject"));
      return;
    }

    try {
      const formData = new FormData();
      formData.append("file", uploadFile);
      formData.append("path", "/");

      const response = await fetch(`/api/projects/${projectId}/files/upload`, {
        method: "POST",
        body: formData,
      });

      const result = await response.json();

      if (response.ok && result.success) {
        setShowUploadModal(false);
        setUploadFile(null);
        fetchFiles();
        alert(t("uploadSuccess"));
      } else {
        alert(t("uploadFailed", { error: result.error || t("unknownError") }));
      }
    } catch (error) {
      console.error("Error uploading file:", error);
      alert(t("uploadFailedNetwork", { error: error instanceof Error ? error.message : t("networkError") }));
    }
  };

  // 处理文件选择
  const handleFileSelect = (file: File | null) => {
    setUploadFile(file);
  };

  // 拖拽相关处理
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];
      // 检查文件类型
      const validExtensions = [
        ".pdf", ".doc", ".docx", ".txt", ".xls", ".xlsx",
        ".ppt", ".pptx", ".jpg", ".jpeg", ".png", ".gif",
        ".bmp", ".zip", ".rar", ".7z"
      ];
      const fileName = file.name.toLowerCase();
      const isValid = validExtensions.some(ext => fileName.endsWith(ext));

      if (isValid) {
        setUploadFile(file);
      } else {
        alert(t("unsupportedFileType"));
      }
    }
  };

  const handleDownload = async (file: AssetFile) => {
    try {
      const response = await fetch(`/api/projects/${projectId}/files/${file.id}/download`);
      if (response.ok) {
        const data = await response.json();
        const link = document.createElement("a");
        link.href = data.downloadUrl;
        link.download = file.fileName;
        link.click();
      } else {
        alert(t("downloadFailed"));
      }
    } catch (error) {
      console.error("Error downloading file:", error);
      alert(t("downloadFailed"));
    }
  };

  const handleDelete = async (fileId: string) => {
    if (!confirm(t("confirmDelete"))) return;

    try {
      const response = await fetch(`/api/projects/${projectId}/files/${fileId}`, {
        method: "DELETE",
      });

      if (response.ok) {
        fetchFiles();
        alert(t("deleteSuccess"));
      } else {
        alert(t("deleteFailed"));
      }
    } catch (error) {
      console.error("Error deleting file:", error);
      alert(t("deleteFailed"));
    }
  };

  const handleMove = async (file: AssetFile) => {
    const newPath = prompt(t("inputNewPath"), file.filePath);
    if (!newPath || newPath === file.filePath) return;

    try {
      const response = await fetch(`/api/projects/${projectId}/files/${file.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ filePath: newPath }),
      });

      if (response.ok) {
        fetchFiles();
        alert(t("moveSuccess"));
      } else {
        alert(t("moveFailed"));
      }
    } catch (error) {
      console.error("Error moving file:", error);
      alert(t("moveFailed"));
    }
  };

  const handleEdit = (file: AssetFile) => {
    setEditingFile(file);
    setEditForm({
      fileName: file.fileName,
      filePath: file.filePath,
      description: file.description || "",
    });
    setShowEditModal(true);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingFile || !projectId) return;

    try {
      const response = await fetch(`/api/projects/${projectId}/files/${editingFile.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editForm),
      });

      if (response.ok) {
        setShowEditModal(false);
        setEditingFile(null);
        fetchFiles();
        alert(t("editSuccess"));
      } else {
        alert(t("editFailed"));
      }
    } catch (error) {
      console.error("Error updating file:", error);
      alert(t("editFailed"));
    }
  };

  const formatFileSize = (size: string | null) => {
    if (!size) return "-";
    const bytes = parseInt(size);
    if (isNaN(bytes)) return size;
    const kb = bytes / 1024;
    const mb = kb / 1024;
    if (mb >= 1) return `${mb.toFixed(2)} MB`;
    if (kb >= 1) return `${kb.toFixed(2)} KB`;
    return `${bytes} B`;
  };

  return (
    <div className="space-y-4">
      {!projectId ? (
        <div className="text-center py-8 text-gray-500 bg-gray-50 rounded-lg">
          <div className="text-4xl mb-2">📁</div>
          <p>{t("selectProjectFirst")}</p>
        </div>
      ) : (
        <>
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-semibold">{t("title")}</h2>
            <div className="flex gap-2">
              <button
                onClick={() => setShowUploadModal(true)}
                className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
              >
                {t("upload")}
              </button>
              <button
                onClick={fetchFiles}
                className="px-4 py-2 bg-gray-500 text-white rounded hover:bg-gray-600"
              >
                {t("refresh")}
              </button>
            </div>
          </div>

          {isLoading ? (
            <div className="text-center py-8">{t("loading")}</div>
          ) : files.length === 0 ? (
            <div className="text-center py-8 text-gray-500">{t("noFiles")}</div>
          ) : (
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  {t("fileName")}
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  {t("type")}
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  {t("size")}
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  {t("path")}
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  {t("uploadTime")}
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  {t("actions")}
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {files.map((file) => (
                <tr key={file.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">{file.fileName}</div>
                    {file.description && (
                      <div className="text-sm text-gray-500">{file.description}</div>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">{file.fileType || "-"}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">{formatFileSize(file.fileSize)}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">{file.filePath}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">
                      {new Date(file.createdAt).toLocaleString("zh-CN")}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <button
                      onClick={() => handleDownload(file)}
                      className="text-blue-600 hover:text-blue-900 mr-3"
                    >
                      {t("download")}
                    </button>
                    <button
                      onClick={() => handleMove(file)}
                      className="text-green-600 hover:text-green-900 mr-3"
                    >
                      {t("move")}
                    </button>
                    <button
                      onClick={() => handleEdit(file)}
                      className="text-yellow-600 hover:text-yellow-900 mr-3"
                    >
                      {t("edit")}
                    </button>
                    <button
                      onClick={() => handleDelete(file.id)}
                      className="text-red-600 hover:text-red-900"
                    >
                      {t("delete")}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      </>
      )}

      {/* 上传文件模态框 */}
      {showUploadModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold mb-4">{t("uploadFile")}</h3>
            <form onSubmit={handleUpload}>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {t("selectOrDragFile")}
                </label>
                <div
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  onClick={() => {
                    const input = document.getElementById('fileInput') as HTMLInputElement;
                    if (input) {
                      input.click();
                    }
                  }}
                  className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
                    isDragging
                      ? 'border-blue-500 bg-blue-50'
                      : uploadFile
                      ? 'border-green-500 bg-green-50'
                      : 'border-gray-300 hover:border-gray-400'
                  }`}
                >
                  {uploadFile ? (
                    <div className="space-y-2">
                      <div className="text-4xl">📄</div>
                      <div className="text-sm font-medium text-gray-900">
                        {uploadFile.name}
                      </div>
                      <div className="text-xs text-gray-500">
                        {(uploadFile.size / 1024).toFixed(2)} KB
                      </div>
                      <div
                        onClick={(e) => {
                          e.stopPropagation();
                          setUploadFile(null);
                        }}
                        className="text-red-500 text-sm hover:text-red-700 cursor-pointer"
                      >
                        {t("clickToReSelect")}
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <div className="text-4xl">📁</div>
                      <div className="text-sm font-medium text-gray-700">
                        {t("clickOrDragFileHere")}
                      </div>
                      <div className="text-xs text-gray-500">
                        {t("supportedFormats")}
                      </div>
                    </div>
                  )}
                  <input
                    id="fileInput"
                    type="file"
                    onChange={(e) => handleFileSelect(e.target.files?.[0] || null)}
                    accept=".pdf,.doc,.docx,.txt,.xls,.xlsx,.ppt,.pptx,.jpg,.jpeg,.png,.gif,.bmp,.zip,.rar,.7z"
                    className="hidden"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowUploadModal(false);
                    setUploadFile(null);
                  }}
                  className="px-4 py-2 bg-gray-300 text-gray-700 rounded hover:bg-gray-400"
                >
                  {t("cancel")}
                </button>
                <button
                  type="submit"
                  disabled={!uploadFile}
                  className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:bg-gray-300 disabled:cursor-not-allowed"
                >
                  {t("upload")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 修改文件模态框 */}
      {showEditModal && editingFile && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold mb-4">{t("editFile")}</h3>
            <form onSubmit={handleSaveEdit}>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t("fileName")}
                </label>
                <input
                  type="text"
                  value={editForm.fileName}
                  onChange={(e) => setEditForm({ ...editForm, fileName: e.target.value })}
                  className="w-full border border-gray-300 rounded px-3 py-2"
                  required
                />
              </div>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t("filePath")}
                </label>
                <input
                  type="text"
                  value={editForm.filePath}
                  onChange={(e) => setEditForm({ ...editForm, filePath: e.target.value })}
                  className="w-full border border-gray-300 rounded px-3 py-2"
                  required
                />
              </div>
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {t("description")}
                </label>
                <textarea
                  value={editForm.description}
                  onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                  className="w-full border border-gray-300 rounded px-3 py-2"
                  rows={3}
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowEditModal(false);
                    setEditingFile(null);
                  }}
                  className="px-4 py-2 bg-gray-300 text-gray-700 rounded hover:bg-gray-400"
                >
                  {t("cancel")}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
                >
                  {t("save")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
