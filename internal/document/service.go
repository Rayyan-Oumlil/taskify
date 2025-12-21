package document

// Service handles business logic for documents
type Service struct {
	repo *Repository
}

// NewService creates a new document service
func NewService(repo *Repository) *Service {
	return &Service{repo: repo}
}

// CreateDocument creates a new document
func (s *Service) CreateDocument(req *CreateDocumentRequest) (*Document, error) {
	doc := &Document{
		Name:        req.Name,
		Type:        req.Type,
		Size:        req.Size,
		OwnerID:     req.OwnerID,
		Folder:      req.Folder,
		Tags:        req.Tags,
		IsStarred:   false,
		Thumbnail:   req.Thumbnail,
		Description: req.Description,
	}

	if doc.Tags == nil {
		doc.Tags = []string{}
	}

	err := s.repo.Create(doc)
	if err != nil {
		return nil, err
	}

	return doc, nil
}

// GetDocument retrieves a document by ID
func (s *Service) GetDocument(id int) (*Document, error) {
	return s.repo.GetByID(id)
}

// GetAllDocuments retrieves all documents
func (s *Service) GetAllDocuments() ([]*Document, error) {
	return s.repo.GetAll()
}

// GetDocumentsByOwner retrieves all documents for an owner
func (s *Service) GetDocumentsByOwner(ownerID int) ([]*Document, error) {
	return s.repo.GetByOwner(ownerID)
}

// UpdateDocument updates an existing document
func (s *Service) UpdateDocument(id int, req *UpdateDocumentRequest) (*Document, error) {
	// Get existing document first
	existingDoc, err := s.repo.GetByID(id)
	if err != nil {
		return nil, err
	}

	// Update only provided fields
	doc := &Document{
		Name:        existingDoc.Name,
		Folder:      existingDoc.Folder,
		Tags:        existingDoc.Tags,
		IsStarred:   existingDoc.IsStarred,
		Description: existingDoc.Description,
	}

	// Update fields if provided
	if req.Name != nil {
		doc.Name = *req.Name
	}
	if req.Folder != nil {
		doc.Folder = req.Folder
	}
	if req.Tags != nil {
		doc.Tags = req.Tags
	}
	if req.IsStarred != nil {
		doc.IsStarred = *req.IsStarred
	}
	if req.Description != nil {
		doc.Description = req.Description
	}

	err = s.repo.Update(id, doc)
	if err != nil {
		return nil, err
	}

	// Fetch updated document
	return s.repo.GetByID(id)
}

// DeleteDocument removes a document
func (s *Service) DeleteDocument(id int) error {
	return s.repo.Delete(id)
}

