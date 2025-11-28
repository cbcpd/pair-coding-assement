import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { BACKEND_CONFIG } from '@/config/backend';

interface EditorState {
  code: string;
  language: string;
  roomId: string | null;
  isConnecting: boolean;
  hasError: boolean;
  errorMessage: string | null;
  suggestion: string | null;
}

const initialState: EditorState = {
  code: '',
  language: 'python',
  roomId: null,
  isConnecting: false,
  hasError: false,
  errorMessage: null,
  suggestion: null,
};

export const createRoom = createAsyncThunk(
  'editor/createRoom',
  async (language: string = 'python', { rejectWithValue }) => {
    try {
      const backendUrl = BACKEND_CONFIG.externalBackendUrl || 'http://localhost:8000';
      const response = await fetch(`${backendUrl}/rooms`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ language }),
      });

      if (!response.ok) {
        throw new Error('Failed to create room');
      }

      const data = await response.json();
      return data;
    } catch (error) {
      return rejectWithValue((error as Error).message);
    }
  }
);

export const fetchRoom = createAsyncThunk(
  'editor/fetchRoom',
  async (roomId: string, { rejectWithValue }) => {
    try {
      const backendUrl = BACKEND_CONFIG.externalBackendUrl || 'http://localhost:8000';
      const response = await fetch(`${backendUrl}/rooms/${roomId}`);

      if (!response.ok) {
        throw new Error('Room not found');
      }

      const data = await response.json();
      return data;
    } catch (error) {
      return rejectWithValue((error as Error).message);
    }
  }
);

export const updateRoomCode = createAsyncThunk(
  'editor/updateRoomCode',
  async ({ roomId, code }: { roomId: string; code: string }, { rejectWithValue }) => {
    try {
      const backendUrl = BACKEND_CONFIG.externalBackendUrl || 'http://localhost:8000';
      const response = await fetch(`${backendUrl}/rooms/${roomId}/code`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ code }),
      });

      if (!response.ok) {
        throw new Error('Failed to update code');
      }

      return code;
    } catch (error) {
      return rejectWithValue((error as Error).message);
    }
  }
);

export const requestAutocomplete = createAsyncThunk(
  'editor/requestAutocomplete',
  async ({ code, cursorPosition, language }: { code: string; cursorPosition: number; language: string }, { rejectWithValue }) => {
    try {
      const backendUrl = BACKEND_CONFIG.externalBackendUrl || 'http://localhost:8000';
      const response = await fetch(`${backendUrl}/autocomplete`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ code, cursorPosition, language }),
      });

      if (!response.ok) {
        return null;
      }

      const data = await response.json();
      return data.suggestion;
    } catch (error) {
      return null;
    }
  }
);

const editorSlice = createSlice({
  name: 'editor',
  initialState,
  reducers: {
    setCode: (state, action: PayloadAction<string>) => {
      state.code = action.payload;
    },
    setLanguage: (state, action: PayloadAction<string>) => {
      state.language = action.payload;
    },
    setRoomId: (state, action: PayloadAction<string | null>) => {
      state.roomId = action.payload;
    },
    clearError: (state) => {
      state.hasError = false;
      state.errorMessage = null;
    },
    clearSuggestion: (state) => {
      state.suggestion = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(createRoom.pending, (state) => {
        state.isConnecting = true;
        state.hasError = false;
      })
      .addCase(createRoom.fulfilled, (state, action) => {
        state.isConnecting = false;
        state.roomId = action.payload.id;
        state.code = action.payload.code;
        state.language = action.payload.language;
      })
      .addCase(createRoom.rejected, (state, action) => {
        state.isConnecting = false;
        state.hasError = true;
        state.errorMessage = action.error.message || 'Failed to create room';
      })
      .addCase(fetchRoom.pending, (state) => {
        state.isConnecting = true;
        state.hasError = false;
      })
      .addCase(fetchRoom.fulfilled, (state, action) => {
        state.isConnecting = false;
        state.roomId = action.payload.id;
        state.code = action.payload.code;
        state.language = action.payload.language;
      })
      .addCase(fetchRoom.rejected, (state, action) => {
        state.isConnecting = false;
        state.hasError = true;
        state.errorMessage = action.error.message || 'Room not found';
      })
      .addCase(requestAutocomplete.fulfilled, (state, action) => {
        state.suggestion = action.payload;
      })
      .addCase(requestAutocomplete.rejected, (state) => {
        state.suggestion = null;
      });
  },
});

export const { setCode, setLanguage, setRoomId, clearError, clearSuggestion } = editorSlice.actions;
export default editorSlice.reducer;