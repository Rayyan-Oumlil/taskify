package document

import (
	"database/sql"
	"encoding/json"
	"errors"
	"taskapp/pkg/database"
)

// Repository handles database operations for documents
type Repository struct{}

// NewRepository creates a new document repository
func NewRepository() *Repository {
	return &Repository{}
}

// Create creates a new document in the database
func (r *Repository) Create(doc *Document) error {
	tagsJSON, _ := json.Marshal(doc.Tags)
	query := `INSERT INTO documents (name, type, size, owner_id, folder, tags, is_starred, thumbnail, description, created_at, modified_at) 
			  VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW(), NOW()) 
			  RETURNING id, created_at, modified_at`
	
	err := database.DB.QueryRow(query, doc.Name, doc.Type, doc.Size, doc.OwnerID, doc.Folder, 
		string(tagsJSON), doc.IsStarred, doc.Thumbnail, doc.Description).Scan(
		&doc.ID, &doc.CreatedAt, &doc.ModifiedAt,
	)
	if err != nil {
		return err
	}
	return nil
}

// GetByID retrieves a document by ID
func (r *Repository) GetByID(id int) (*Document, error) {
	doc := &Document{}
	var tagsJSON string
	var folder, thumbnail, description sql.NullString
	
	query := `SELECT id, name, type, size, owner_id, folder, tags, is_starred, thumbnail, description, created_at, modified_at 
			  FROM documents WHERE id = $1`
	
	err := database.DB.QueryRow(query, id).Scan(
		&doc.ID, &doc.Name, &doc.Type, &doc.Size, &doc.OwnerID, &folder,
		&tagsJSON, &doc.IsStarred, &thumbnail, &description, &doc.CreatedAt, &doc.ModifiedAt,
	)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return nil, errors.New("document not found")
		}
		return nil, err
	}

	json.Unmarshal([]byte(tagsJSON), &doc.Tags)
	if folder.Valid {
		doc.Folder = &folder.String
	}
	if thumbnail.Valid {
		doc.Thumbnail = &thumbnail.String
	}
	if description.Valid {
		doc.Description = &description.String
	}

	return doc, nil
}

// GetAll retrieves all documents
func (r *Repository) GetAll() ([]*Document, error) {
	query := `SELECT id, name, type, size, owner_id, folder, tags, is_starred, thumbnail, description, created_at, modified_at 
			  FROM documents ORDER BY created_at DESC`
	
	rows, err := database.DB.Query(query)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	return r.scanDocuments(rows)
}

// GetByOwner retrieves all documents for an owner
func (r *Repository) GetByOwner(ownerID int) ([]*Document, error) {
	query := `SELECT id, name, type, size, owner_id, folder, tags, is_starred, thumbnail, description, created_at, modified_at 
			  FROM documents WHERE owner_id = $1 ORDER BY created_at DESC`
	
	rows, err := database.DB.Query(query, ownerID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	return r.scanDocuments(rows)
}

// Update updates an existing document
func (r *Repository) Update(id int, doc *Document) error {
	tagsJSON, _ := json.Marshal(doc.Tags)
	
	// Handle nullable fields
	var folder, description interface{}
	if doc.Folder != nil {
		folder = *doc.Folder
	}
	if doc.Description != nil {
		description = *doc.Description
	}
	
	query := `UPDATE documents SET name = $1, folder = $2, 
			  tags = $3, is_starred = $4, 
			  description = $5, modified_at = NOW() 
			  WHERE id = $6 RETURNING modified_at`
	
	err := database.DB.QueryRow(query, doc.Name, folder, string(tagsJSON), doc.IsStarred, description, id).Scan(
		&doc.ModifiedAt,
	)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return errors.New("document not found")
		}
		return err
	}
	return nil
}

// Delete removes a document from the database
func (r *Repository) Delete(id int) error {
	query := `DELETE FROM documents WHERE id = $1`
	result, err := database.DB.Exec(query, id)
	if err != nil {
		return err
	}

	rowsAffected, err := result.RowsAffected()
	if err != nil {
		return err
	}

	if rowsAffected == 0 {
		return errors.New("document not found")
	}

	return nil
}

// scanDocuments helper function to scan document rows
func (r *Repository) scanDocuments(rows *sql.Rows) ([]*Document, error) {
	var documents []*Document
	for rows.Next() {
		doc := &Document{}
		var tagsJSON string
		var folder, thumbnail, description sql.NullString
		
		err := rows.Scan(
			&doc.ID, &doc.Name, &doc.Type, &doc.Size, &doc.OwnerID, &folder,
			&tagsJSON, &doc.IsStarred, &thumbnail, &description, &doc.CreatedAt, &doc.ModifiedAt,
		)
		if err != nil {
			return nil, err
		}

		json.Unmarshal([]byte(tagsJSON), &doc.Tags)
		if folder.Valid {
			doc.Folder = &folder.String
		}
		if thumbnail.Valid {
			doc.Thumbnail = &thumbnail.String
		}
		if description.Valid {
			doc.Description = &description.String
		}

		documents = append(documents, doc)
	}

	return documents, nil
}

